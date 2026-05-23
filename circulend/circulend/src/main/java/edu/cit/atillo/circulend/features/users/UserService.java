package edu.cit.atillo.circulend.features.users;

import edu.cit.atillo.circulend.entity.User;
import edu.cit.atillo.circulend.entity.enums.AuthProvider;
import edu.cit.atillo.circulend.features.auth.AuthException;
import edu.cit.atillo.circulend.features.shared.storage.FileStorageService;
import edu.cit.atillo.circulend.features.users.dto.ChangePasswordRequestDTO;
import edu.cit.atillo.circulend.features.users.dto.UserResponseDTO;
import edu.cit.atillo.circulend.repository.UserRepository;
import edu.cit.atillo.circulend.security.CurrentUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final FileStorageService fileStorageService;
    private final PasswordEncoder passwordEncoder;

    public List<UserResponseDTO> listUsers(int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        return userRepository.findAll(PageRequest.of(page, safeSize))
                .map(UserResponseDTO::fromUser)
                .getContent();
    }

    public UserResponseDTO getCurrentUser() {
        return UserResponseDTO.fromUser(getCurrentUserEntity());
    }

    public UserResponseDTO updateCurrentUserAvatar(MultipartFile file) {
        User user = getCurrentUserEntity();
        String oldAvatarUrl = user.getAvatarUrl();
        String newAvatarUrl = fileStorageService.uploadProfileImage(file);
        user.setAvatarUrl(newAvatarUrl);

        try {
            User saved = userRepository.save(user);
            if (oldAvatarUrl != null && !oldAvatarUrl.isBlank() && !oldAvatarUrl.equals(newAvatarUrl)) {
                fileStorageService.deleteByUrl(oldAvatarUrl);
            }
            return UserResponseDTO.fromUser(saved);
        } catch (RuntimeException ex) {
            fileStorageService.deleteByUrl(newAvatarUrl);
            throw ex;
        }
    }

    public UserResponseDTO removeCurrentUserAvatar() {
        User user = getCurrentUserEntity();
        String oldAvatarUrl = user.getAvatarUrl();
        user.setAvatarUrl(null);
        User saved = userRepository.save(user);
        fileStorageService.deleteByUrl(oldAvatarUrl);
        return UserResponseDTO.fromUser(saved);
    }

    public void changeCurrentUserPassword(ChangePasswordRequestDTO request) {
        User user = getCurrentUserEntity();
        if (user.getAuthProvider() != AuthProvider.LOCAL) {
            throw new AuthException(
                    "AUTH-008",
                    "Password changes are only available for local accounts.",
                    HttpStatus.BAD_REQUEST
            );
        }

        String currentPassword = request.getCurrentPassword() == null ? "" : request.getCurrentPassword().trim();
        String newPassword = request.getNewPassword() == null ? "" : request.getNewPassword().trim();

        if (currentPassword.isBlank() || newPassword.isBlank()) {
            throw new AuthException("AUTH-009", "Current and new password are required.", HttpStatus.BAD_REQUEST);
        }
        if (newPassword.length() < 8) {
            throw new AuthException("AUTH-010", "New password must be at least 8 characters.", HttpStatus.BAD_REQUEST);
        }
        if (user.getPassword() == null || !passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new AuthException("AUTH-011", "Current password is incorrect.", HttpStatus.BAD_REQUEST);
        }
        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new AuthException("AUTH-012", "New password must be different from current password.", HttpStatus.BAD_REQUEST);
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    private User getCurrentUserEntity() {
        Long userId = currentUserService.getCurrentUserId();
        return userRepository.findById(userId)
                .orElseThrow(() -> new AuthException(
                        "AUTH-002",
                        "Invalid or expired token",
                        HttpStatus.UNAUTHORIZED
                ));
    }
}
