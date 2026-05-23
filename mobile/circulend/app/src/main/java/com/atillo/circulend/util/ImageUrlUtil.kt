package com.atillo.circulend.util

import com.atillo.circulend.data.remote.RetrofitClient

object ImageUrlUtil {
    fun resolve(url: String?): String? {
        if (url.isNullOrBlank()) return null
        return if (url.startsWith("http://") || url.startsWith("https://")) {
            url
        } else {
            RetrofitClient.BASE_URL.removeSuffix("/") + "/" + url.trimStart('/')
        }
    }
}
