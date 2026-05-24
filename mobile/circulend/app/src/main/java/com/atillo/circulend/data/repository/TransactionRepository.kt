package com.atillo.circulend.data.repository

import android.content.Context
import android.net.Uri
import com.atillo.circulend.data.model.request.BorrowRequest
import com.atillo.circulend.data.model.response.ApiResponse
import com.atillo.circulend.data.model.response.BorrowResponse
import com.atillo.circulend.data.model.response.ReturnResponse
import com.atillo.circulend.data.model.response.UserTransactionResponse
import com.atillo.circulend.data.remote.RetrofitClient
import com.atillo.circulend.data.remote.TransactionApiService
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response
import java.io.File

class TransactionRepository(
    private val api: TransactionApiService = RetrofitClient.transactionApi
) {
    fun borrow(itemId: Long, assetTag: String, onResult: (BorrowResult) -> Unit) {
        api.borrow(BorrowRequest(itemId = itemId, assetTag = assetTag))
            .enqueue(object : Callback<ApiResponse<BorrowResponse>> {
                override fun onResponse(
                    call: Call<ApiResponse<BorrowResponse>>,
                    response: Response<ApiResponse<BorrowResponse>>
                ) {
                    val body = response.body()
                    when {
                        response.code() == 401 -> onResult(BorrowResult.Unauthorized)
                        response.isSuccessful && body?.success == true && body.data != null ->
                            onResult(BorrowResult.Success(body.data))
                        else -> onResult(
                            BorrowResult.Error(
                                body?.error?.message ?: "Borrow failed (${response.code()})"
                            )
                        )
                    }
                }

                override fun onFailure(
                    call: Call<ApiResponse<BorrowResponse>>,
                    t: Throwable
                ) {
                    onResult(
                        BorrowResult.Error("Network error: ${t.localizedMessage ?: "Unknown"}")
                    )
                }
            })
    }

    fun getUserTransactions(onResult: (UserTransactionsResult) -> Unit) {
        api.getUserTransactions().enqueue(object : Callback<ApiResponse<List<UserTransactionResponse>>> {
            override fun onResponse(
                call: Call<ApiResponse<List<UserTransactionResponse>>>,
                response: Response<ApiResponse<List<UserTransactionResponse>>>
            ) {
                val body = response.body()
                when {
                    response.code() == 401 -> onResult(UserTransactionsResult.Unauthorized)
                    response.isSuccessful && body?.success == true && body.data != null ->
                        onResult(UserTransactionsResult.Success(body.data))
                    else -> onResult(
                        UserTransactionsResult.Error(
                            body?.error?.message ?: "Failed to load transactions (${response.code()})"
                        )
                    )
                }
            }

            override fun onFailure(
                call: Call<ApiResponse<List<UserTransactionResponse>>>,
                t: Throwable
            ) {
                onResult(UserTransactionsResult.Error("Network error: ${t.localizedMessage ?: "Unknown"}"))
            }
        })
    }

    fun returnItem(
        transactionId: Long,
        assetTag: String,
        condition: String,
        proofImageUri: Uri?,
        context: Context,
        onResult: (ReturnItemResult) -> Unit
    ) {
        val assetTagPart = assetTag.toRequestBody("text/plain".toMediaTypeOrNull())
        val conditionPart = condition.toRequestBody("text/plain".toMediaTypeOrNull())
        val proofPart = proofImageUri?.let { toMultipartPart(context, it) }

        api.returnItemMultipart(transactionId, assetTagPart, conditionPart, proofPart)
            .enqueue(object : Callback<ApiResponse<ReturnResponse>> {
            override fun onResponse(
                call: Call<ApiResponse<ReturnResponse>>,
                response: Response<ApiResponse<ReturnResponse>>
            ) {
                val body = response.body()
                when {
                    response.code() == 401 -> onResult(ReturnItemResult.Unauthorized)
                    response.isSuccessful && body?.success == true && body.data != null ->
                        onResult(ReturnItemResult.Success(body.data))
                    else -> onResult(
                        ReturnItemResult.Error(
                            body?.error?.message ?: "Return failed (${response.code()})"
                        )
                    )
                }
            }

            override fun onFailure(call: Call<ApiResponse<ReturnResponse>>, t: Throwable) {
                onResult(ReturnItemResult.Error("Network error: ${t.localizedMessage ?: "Unknown"}"))
            }
        })
    }

    private fun toMultipartPart(context: Context, uri: Uri): MultipartBody.Part? {
        return runCatching {
            val resolver = context.contentResolver
            val mimeType = resolver.getType(uri)?.ifBlank { "image/*" } ?: "image/*"
            val suffix = when (mimeType.lowercase()) {
                "image/png" -> ".png"
                "image/webp" -> ".webp"
                else -> ".jpg"
            }
            val tempFile = File.createTempFile("return_proof_", suffix, context.cacheDir)
            resolver.openInputStream(uri).use { input ->
                tempFile.outputStream().use { output ->
                    input?.copyTo(output)
                }
            }
            val body: RequestBody = tempFile.asRequestBody(mimeType.toMediaTypeOrNull())
            MultipartBody.Part.createFormData("proofImage", tempFile.name, body)
        }.getOrNull()
    }
}

sealed class BorrowResult {
    data class Success(val data: BorrowResponse) : BorrowResult()
    data object Unauthorized : BorrowResult()
    data class Error(val message: String) : BorrowResult()
}

sealed class UserTransactionsResult {
    data class Success(val transactions: List<UserTransactionResponse>) : UserTransactionsResult()
    data object Unauthorized : UserTransactionsResult()
    data class Error(val message: String) : UserTransactionsResult()
}

sealed class ReturnItemResult {
    data class Success(val data: ReturnResponse) : ReturnItemResult()
    data object Unauthorized : ReturnItemResult()
    data class Error(val message: String) : ReturnItemResult()
}
