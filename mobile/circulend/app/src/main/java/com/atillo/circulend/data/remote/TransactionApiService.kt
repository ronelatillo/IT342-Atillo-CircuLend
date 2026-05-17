package com.atillo.circulend.data.remote

import com.atillo.circulend.data.model.request.BorrowRequest
import com.atillo.circulend.data.model.request.ReturnRequest
import com.atillo.circulend.data.model.response.ApiResponse
import com.atillo.circulend.data.model.response.BorrowResponse
import com.atillo.circulend.data.model.response.ReturnResponse
import com.atillo.circulend.data.model.response.UserTransactionResponse
import retrofit2.Call
import retrofit2.http.GET
import retrofit2.http.Body
import retrofit2.http.POST
import retrofit2.http.Path

interface TransactionApiService {
    @POST("api/transactions/borrow")
    fun borrow(@Body request: BorrowRequest): Call<ApiResponse<BorrowResponse>>

    @POST("api/transactions/return/{id}")
    fun returnItem(
        @Path("id") transactionId: Long,
        @Body request: ReturnRequest
    ): Call<ApiResponse<ReturnResponse>>

    @GET("api/transactions/user")
    fun getUserTransactions(): Call<ApiResponse<List<UserTransactionResponse>>>
}
