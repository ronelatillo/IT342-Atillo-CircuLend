package edu.cit.atillo.circulend.features.transactions.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class UserTransactionDTO {
    private Long transactionId;
    private Long userId;
    private Long itemId;
    private String itemName;
    private String imageFileUrl;
    private String assetTag;
    private LocalDateTime borrowDate;
    private LocalDateTime dueDate;
    private LocalDateTime returnDate;
    private String status;
    private String returnCondition;
    private String returnProofImageUrl;
    private String borrowerEmail;
    private String borrowerName;
    private String borrowerAvatarUrl;
}
