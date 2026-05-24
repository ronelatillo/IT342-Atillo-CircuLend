package com.atillo.circulend.data.remote

import com.atillo.circulend.data.model.request.BorrowRequest
import com.atillo.circulend.data.model.response.ApiResponse
import com.atillo.circulend.data.model.response.BorrowResponse
import com.atillo.circulend.data.model.response.ReturnResponse
import com.atillo.circulend.data.model.response.UserTransactionResponse
import okhttp3.MultipartBody
import okhttp3.RequestBody
import retrofit2.Call
import retrofit2.http.GET
import retrofit2.http.Body
import retrofit2.http.Multipart
import retrofit2.http.POST
import retrofit2.http.Part
import retrofit2.http.Path

interface TransactionApiService {
    @POST("api/transactions/borrow")
    fun borrow(@Body request: BorrowRequest): Call<ApiResponse<BorrowResponse>>

    @Multipart
    @POST("api/transactions/return/{id}")
    fun returnItemMultipart(
        @Path("id") transactionId: Long,
        @Part("assetTag") assetTag: RequestBody,
        @Part("condition") condition: RequestBody,
        @Part proofImage: MultipartBody.Part?
    ): Call<ApiResponse<ReturnResponse>>

    @GET("api/transactions/user")
    fun getUserTransactions(): Call<ApiResponse<List<UserTransactionResponse>>>
}
