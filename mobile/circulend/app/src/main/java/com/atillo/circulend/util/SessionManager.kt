package com.atillo.circulend.util

// util/SessionManager.kt
import android.content.Context
import com.atillo.circulend.data.model.response.UserDto

class SessionManager(context: Context) {
    private val prefs = context.getSharedPreferences("circulend_session", Context.MODE_PRIVATE)

    fun saveToken(token: String) = prefs.edit().putString("token", token).apply()
    fun saveRole(role: String) = prefs.edit().putString("role", role).apply()
    fun saveAuthProvider(provider: String?) = prefs.edit().putString("auth_provider", provider).apply()
    fun saveAvatarUrl(url: String?) = prefs.edit().putString("avatar_url", url).apply()
    fun saveEmail(email: String?) = prefs.edit().putString("email", email).apply()
    fun saveFirstName(firstName: String?) = prefs.edit().putString("first_name", firstName).apply()
    fun saveLastName(lastName: String?) = prefs.edit().putString("last_name", lastName).apply()

    fun saveUser(user: UserDto) {
        saveRole(user.role)
        saveAuthProvider(user.authProvider)
        saveAvatarUrl(user.avatarUrl)
        saveEmail(user.email)
        saveFirstName(user.firstName)
        saveLastName(user.lastName)
    }

    fun getToken(): String? = prefs.getString("token", null)
    fun getRole(): String? = prefs.getString("role", null)
    fun getAuthProvider(): String? = prefs.getString("auth_provider", null)
    fun getAvatarUrl(): String? = prefs.getString("avatar_url", null)
    fun getEmail(): String? = prefs.getString("email", null)
    fun getFirstName(): String? = prefs.getString("first_name", null)
    fun getLastName(): String? = prefs.getString("last_name", null)
    fun clear() = prefs.edit().clear().apply()
}