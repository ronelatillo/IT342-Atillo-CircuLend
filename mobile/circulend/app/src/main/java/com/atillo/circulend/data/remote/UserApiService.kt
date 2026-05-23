package com.atillo.circulend.data.remote

import com.atillo.circulend.data.model.request.ChangePasswordRequest
import com.atillo.circulend.data.model.response.ApiResponse
import com.atillo.circulend.data.model.response.UserDto
import okhttp3.MultipartBody
import retrofit2.Call
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Multipart
import retrofit2.http.PATCH
import retrofit2.http.Part

interface UserApiService {
    @GET("api/user/me")
    fun me(): Call<ApiResponse<UserDto>>

    @Multipart
    @PATCH("api/user/me/avatar")
    fun uploadAvatar(@Part file: MultipartBody.Part): Call<ApiResponse<UserDto>>

    @DELETE("api/user/me/avatar")
    fun removeAvatar(): Call<ApiResponse<UserDto>>

    @PATCH("api/user/me/password")
    fun changePassword(@Body request: ChangePasswordRequest): Call<ApiResponse<String>>
}