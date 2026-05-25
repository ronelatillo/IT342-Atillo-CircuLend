package com.atillo.circulend.data.model.response

data class UserTransactionResponse(
    val transactionId: Long,
    val userId: Long,
    val itemId: Long,
    val itemName: String,
    val imageFileUrl: String?,
    val assetTag: String,
    val borrowDate: String,
    val dueDate: String?,
    val returnDate: String?,
    val status: String,
    val returnCondition: String?,
    val returnProofImageUrl: String?,
    val borrowerEmail: String?,
    val borrowerName: String?
)
