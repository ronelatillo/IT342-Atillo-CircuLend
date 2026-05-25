package edu.cit.atillo.circulend.features.transactions;

import edu.cit.atillo.circulend.entity.AuditLog;
import edu.cit.atillo.circulend.entity.Item;
import edu.cit.atillo.circulend.entity.Transaction;
import edu.cit.atillo.circulend.entity.User;
import edu.cit.atillo.circulend.entity.enums.AuditActionType;
import edu.cit.atillo.circulend.entity.enums.ItemStatus;
import edu.cit.atillo.circulend.entity.enums.ReturnCondition;
import edu.cit.atillo.circulend.entity.enums.TransactionStatus;
import edu.cit.atillo.circulend.features.auth.AuthException;
import edu.cit.atillo.circulend.features.shared.storage.FileStorageService;
import edu.cit.atillo.circulend.features.transactions.dto.BorrowRequestDTO;
import edu.cit.atillo.circulend.features.transactions.dto.BorrowResponseDTO;
import edu.cit.atillo.circulend.features.transactions.dto.ReturnRequestDTO;
import edu.cit.atillo.circulend.features.transactions.dto.ReturnResponseDTO;
import edu.cit.atillo.circulend.features.transactions.dto.UserTransactionDTO;
import edu.cit.atillo.circulend.repository.AuditLogRepository;
import edu.cit.atillo.circulend.repository.ItemRepository;
import edu.cit.atillo.circulend.repository.TransactionRepository;
import edu.cit.atillo.circulend.repository.UserRepository;
import edu.cit.atillo.circulend.features.shared.service.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TransactionService {
    private static final int BORROW_DUE_IN_DAYS = 1;
    private static final long MAX_IMAGE_BYTES = 5 * 1024 * 1024;
    private static final List<String> ALLOWED_MIME_TYPES = List.of(
            "image/png", "image/jpeg", "image/webp"
    );

    private final TransactionRepository transactionRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final EmailService emailService;
    private final FileStorageService fileStorageService;

    @Transactional
    public BorrowResponseDTO borrow(BorrowRequestDTO req, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthException("AUTH-002", "Invalid or expired token", HttpStatus.UNAUTHORIZED));

        Item item = itemRepository.findById(req.getItemId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "DB-001: Item not found"));

        if (item.getStatus() != ItemStatus.AVAILABLE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "BUSINESS-001: Item is unavailable");
        }

        if (!item.getAssetTag().equalsIgnoreCase(req.getAssetTag().trim())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "VALID-001: Asset tag mismatch");
        }

        Transaction tx = new Transaction();
        tx.setUser(user);
        tx.setItem(item);
        tx.setBorrowDate(LocalDateTime.now());
        tx.setDueDate(tx.getBorrowDate().plusDays(BORROW_DUE_IN_DAYS));
        tx.setStatus(TransactionStatus.ACTIVE);
        item.setStatus(ItemStatus.BORROWED);

        Transaction saved = transactionRepository.save(tx);
        itemRepository.save(item);

        boolean sent = emailService.sendBorrowReceipt(
                user.getEmail(),
                item.getName(),
                saved.getBorrowDate().toString()
        );
        writeSmtpAudit(user, sent,
                sent ? "Borrow receipt sent for tx " + saved.getTransactionId() + " (" + item.getAssetTag() + ")"
                        : "Borrow receipt failed for tx " + saved.getTransactionId() + " (" + item.getAssetTag() + ")");

        return new BorrowResponseDTO(
                saved.getTransactionId(),
                item.getItemId(),
                item.getName(),
                saved.getBorrowDate(),
                saved.getDueDate(),
                saved.getStatus().name()
        );
    }

    @Transactional
    public ReturnResponseDTO returnItem(Long transactionId, ReturnRequestDTO req, Long userId) {
        return returnItem(transactionId, req.getAssetTag(), req.getCondition(), null, userId);
    }

    @Transactional
    public ReturnResponseDTO returnItem(
            Long transactionId,
            String assetTag,
            String conditionValue,
            MultipartFile proofImage,
            Long userId
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthException("AUTH-002", "Invalid or expired token", HttpStatus.UNAUTHORIZED));

        Transaction tx = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "DB-001: Transaction not found"));

        if (!tx.getUser().getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "BUSINESS-002: Cannot return item not borrowed by you");
        }

        if (tx.getStatus() != TransactionStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "BUSINESS-001: Transaction is not active");
        }

        Item item = tx.getItem();
        if (assetTag == null || assetTag.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "VALID-001: Asset tag is required");
        }
        if (!item.getAssetTag().equalsIgnoreCase(assetTag.trim())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "VALID-001: Asset tag mismatch");
        }

        ReturnCondition condition = parseReturnCondition(conditionValue);
        String proofImageUrl = tx.getReturnProofImageUrl();
        if (proofImage != null && !proofImage.isEmpty()) {
            validateImage(proofImage);
            proofImageUrl = fileStorageService.uploadItemImage(proofImage);
        }

        tx.setStatus(TransactionStatus.COMPLETED);
        tx.setReturnDate(LocalDateTime.now());
        tx.setReturnCondition(condition);
        tx.setReturnProofImageUrl(proofImageUrl);
        item.setStatus(ItemStatus.AVAILABLE);

        transactionRepository.save(tx);
        itemRepository.save(item);

        boolean sent = emailService.sendReturnReceipt(
                user.getEmail(),
                item.getName(),
                tx.getReturnDate().toString()
        );
        writeSmtpAudit(user, sent,
                sent ? "Return receipt sent for tx " + tx.getTransactionId() + " (" + item.getAssetTag() + ")"
                        : "Return receipt failed for tx " + tx.getTransactionId() + " (" + item.getAssetTag() + ")");

        return new ReturnResponseDTO(
                tx.getTransactionId(),
                tx.getReturnDate(),
                tx.getStatus().name(),
                tx.getReturnCondition() != null ? tx.getReturnCondition().name() : null,
                tx.getReturnProofImageUrl()
        );
    }

    public List<UserTransactionDTO> getUserTransactions(Long userId) {
        return transactionRepository.findByUserUserIdOrderByBorrowDateDesc(userId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    public List<UserTransactionDTO> getAllTransactions() {
        return transactionRepository.findAllByOrderByBorrowDateDesc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    private UserTransactionDTO toDto(Transaction tx) {
        User u = tx.getUser();
        String borrowerName = ((u.getFirstName() != null ? u.getFirstName() : "") + " "
                + (u.getLastName() != null ? u.getLastName() : "")).trim();
        if (borrowerName.isEmpty()) {
            borrowerName = "—";
        }
        return new UserTransactionDTO(
                tx.getTransactionId(),
                u.getUserId(),
                tx.getItem().getItemId(),
                tx.getItem().getName(),
                tx.getItem().getImageFileUrl(),
                tx.getItem().getAssetTag(),
                tx.getBorrowDate(),
                tx.getDueDate(),
                tx.getReturnDate(),
                tx.getStatus().name(),
                tx.getReturnCondition() != null ? tx.getReturnCondition().name() : null,
                tx.getReturnProofImageUrl(),
                u.getEmail(),
                borrowerName,
                u.getAvatarUrl()
        );
    }

    private ReturnCondition parseReturnCondition(String conditionValue) {
        if (conditionValue == null || conditionValue.isBlank()) {
            return ReturnCondition.GOOD;
        }
        try {
            return ReturnCondition.valueOf(conditionValue.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "VALID-001: Invalid return condition. Allowed: GOOD, DAMAGED, MISSING_PARTS"
            );
        }
    }

    private void validateImage(MultipartFile file) {
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "VALID-001: Proof image exceeds 5MB");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "VALID-001: Invalid proof image type. Allowed: png, jpeg, webp"
            );
        }
    }

    private void writeSmtpAudit(User user, boolean sent, String description) {
        AuditLog log = new AuditLog();
        log.setUser(user);
        log.setActionType(sent ? AuditActionType.SMTP_SENT : AuditActionType.SMTP_FAILED);
        log.setDescription(description);
        auditLogRepository.save(log);
    }
}
