package com.atillo.circulend.data.model.request

data class ChangePasswordRequest(
    val currentPassword: String,
    val newPassword: String
)
