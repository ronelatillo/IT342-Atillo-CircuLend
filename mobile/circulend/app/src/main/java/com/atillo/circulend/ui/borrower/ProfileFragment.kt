package com.atillo.circulend.ui.borrower

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.fragment.app.Fragment
import com.atillo.circulend.R
import com.atillo.circulend.data.model.response.UserDto
import com.atillo.circulend.data.repository.AuthResult
import com.atillo.circulend.data.repository.TransactionRepository
import com.atillo.circulend.data.repository.UserTransactionsResult
import com.atillo.circulend.data.repository.UserRepository
import com.atillo.circulend.ui.auth.LoginActivity
import com.atillo.circulend.util.HeaderProfileBinder
import com.atillo.circulend.util.ImageUrlUtil
import com.atillo.circulend.util.SessionManager
import com.bumptech.glide.Glide
import com.google.android.material.button.MaterialButton
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.time.LocalDateTime

class ProfileFragment : Fragment(R.layout.fragment_profile) {
    private val userRepository = UserRepository()
    private val transactionRepository = TransactionRepository()
    private lateinit var sessionManager: SessionManager

    private lateinit var ivProfilePhoto: ImageView
    private lateinit var etFullName: EditText
    private lateinit var etRole: EditText
    private lateinit var etEmail: EditText
    private lateinit var passwordSection: LinearLayout
    private lateinit var tvPasswordManagedByGoogle: TextView
    private lateinit var etCurrentPassword: EditText
    private lateinit var etNewPassword: EditText
    private lateinit var etConfirmPassword: EditText
    private lateinit var btnSavePassword: MaterialButton
    private lateinit var btnUploadPhoto: MaterialButton
    private lateinit var btnRemovePhoto: MaterialButton
    private lateinit var tvProfileActiveBorrowingsCount: TextView
    private lateinit var tvProfileOverdueCount: TextView
    private lateinit var tvProfileCompletedCount: TextView

    private val imagePicker = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) uploadAvatar(uri)
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        sessionManager = SessionManager(requireContext())

        ivProfilePhoto = view.findViewById(R.id.ivProfilePhoto)
        etFullName = view.findViewById(R.id.etFullName)
        etRole = view.findViewById(R.id.etRole)
        etEmail = view.findViewById(R.id.etEmail)
        passwordSection = view.findViewById(R.id.passwordSection)
        tvPasswordManagedByGoogle = view.findViewById(R.id.tvPasswordManagedByGoogle)
        etCurrentPassword = view.findViewById(R.id.etCurrentPassword)
        etNewPassword = view.findViewById(R.id.etNewPassword)
        etConfirmPassword = view.findViewById(R.id.etConfirmPassword)
        btnSavePassword = view.findViewById(R.id.btnSavePassword)
        btnUploadPhoto = view.findViewById(R.id.btnUploadPhoto)
        btnRemovePhoto = view.findViewById(R.id.btnRemovePhoto)
        tvProfileActiveBorrowingsCount = view.findViewById(R.id.tvProfileActiveBorrowingsCount)
        tvProfileOverdueCount = view.findViewById(R.id.tvProfileOverdueCount)
        tvProfileCompletedCount = view.findViewById(R.id.tvProfileCompletedCount)

        HeaderProfileBinder.bind(view, sessionManager)
        bindFromSession()
        fetchProfile()
        loadActivitySummary()

        btnUploadPhoto.setOnClickListener { imagePicker.launch("image/*") }
        btnRemovePhoto.setOnClickListener { removeAvatar() }
        btnSavePassword.setOnClickListener { savePassword() }
    }

    override fun onResume() {
        super.onResume()
        view?.let { HeaderProfileBinder.bind(it, sessionManager) }
        loadActivitySummary()
    }

    private fun fetchProfile() {
        userRepository.me { result ->
            activity?.runOnUiThread {
                when (result) {
                    is AuthResult.Success -> {
                        sessionManager.saveUser(result.data)
                        renderProfile(result.data)
                        view?.let { HeaderProfileBinder.bind(it, sessionManager) }
                    }
                    is AuthResult.Error -> handleError(result.message)
                }
            }
        }
    }

    private fun renderProfile(user: UserDto) {
        etFullName.setText("${user.firstName} ${user.lastName}".trim())
        etRole.setText(user.role)
        etEmail.setText(user.email)

        val isGoogle = user.authProvider.equals("GOOGLE", ignoreCase = true)
        passwordSection.visibility = if (isGoogle) View.GONE else View.VISIBLE
        tvPasswordManagedByGoogle.visibility = if (isGoogle) View.VISIBLE else View.GONE

        val avatarUrl = ImageUrlUtil.resolve(user.avatarUrl)
        if (avatarUrl.isNullOrBlank()) {
            ivProfilePhoto.setImageResource(R.drawable.user)
        } else {
            Glide.with(this)
                .load(avatarUrl)
                .placeholder(R.drawable.user)
                .error(R.drawable.user)
                .circleCrop()
                .into(ivProfilePhoto)
        }
    }

    private fun bindFromSession() {
        etFullName.setText(
            listOf(sessionManager.getFirstName(), sessionManager.getLastName())
                .filterNot { it.isNullOrBlank() }
                .joinToString(" ")
        )
        etRole.setText(sessionManager.getRole().orEmpty())
        etEmail.setText(sessionManager.getEmail().orEmpty())

        val isGoogle = sessionManager.getAuthProvider().equals("GOOGLE", ignoreCase = true)
        passwordSection.visibility = if (isGoogle) View.GONE else View.VISIBLE
        tvPasswordManagedByGoogle.visibility = if (isGoogle) View.VISIBLE else View.GONE

        val avatarUrl = ImageUrlUtil.resolve(sessionManager.getAvatarUrl())
        if (avatarUrl.isNullOrBlank()) {
            ivProfilePhoto.setImageResource(R.drawable.user)
        } else {
            Glide.with(this)
                .load(avatarUrl)
                .placeholder(R.drawable.user)
                .error(R.drawable.user)
                .circleCrop()
                .into(ivProfilePhoto)
        }
    }

    private fun uploadAvatar(uri: Uri) {
        val contentResolver = requireContext().contentResolver
        val mimeType = contentResolver.getType(uri) ?: "image/jpeg"
        val bytes = contentResolver.openInputStream(uri)?.use { it.readBytes() }
        if (bytes == null || bytes.isEmpty()) {
            Toast.makeText(requireContext(), "Unable to read image file.", Toast.LENGTH_SHORT).show()
            return
        }

        val requestBody = bytes.toRequestBody(mimeType.toMediaTypeOrNull())
        val part = MultipartBody.Part.createFormData("file", "profile_image", requestBody)

        btnUploadPhoto.isEnabled = false
        userRepository.uploadAvatar(part) { result ->
            activity?.runOnUiThread {
                btnUploadPhoto.isEnabled = true
                when (result) {
                    is AuthResult.Success -> {
                        sessionManager.saveUser(result.data)
                        renderProfile(result.data)
                        view?.let { HeaderProfileBinder.bind(it, sessionManager) }
                        Toast.makeText(requireContext(), "Profile photo updated.", Toast.LENGTH_SHORT).show()
                    }
                    is AuthResult.Error -> handleError(result.message)
                }
            }
        }
    }

    private fun removeAvatar() {
        btnRemovePhoto.isEnabled = false
        userRepository.removeAvatar { result ->
            activity?.runOnUiThread {
                btnRemovePhoto.isEnabled = true
                when (result) {
                    is AuthResult.Success -> {
                        sessionManager.saveUser(result.data)
                        renderProfile(result.data)
                        view?.let { HeaderProfileBinder.bind(it, sessionManager) }
                        Toast.makeText(requireContext(), "Profile photo removed.", Toast.LENGTH_SHORT).show()
                    }
                    is AuthResult.Error -> handleError(result.message)
                }
            }
        }
    }

    private fun savePassword() {
        val current = etCurrentPassword.text.toString()
        val newPass = etNewPassword.text.toString()
        val confirm = etConfirmPassword.text.toString()

        if (current.isBlank() || newPass.isBlank() || confirm.isBlank()) {
            Toast.makeText(requireContext(), "Please complete all password fields.", Toast.LENGTH_SHORT).show()
            return
        }
        if (newPass != confirm) {
            Toast.makeText(requireContext(), "New password and confirmation do not match.", Toast.LENGTH_SHORT).show()
            return
        }

        btnSavePassword.isEnabled = false
        userRepository.changePassword(current, newPass) { result ->
            activity?.runOnUiThread {
                btnSavePassword.isEnabled = true
                when (result) {
                    is AuthResult.Success -> {
                        etCurrentPassword.text?.clear()
                        etNewPassword.text?.clear()
                        etConfirmPassword.text?.clear()
                        Toast.makeText(requireContext(), result.data, Toast.LENGTH_SHORT).show()
                    }
                    is AuthResult.Error -> handleError(result.message)
                }
            }
        }
    }

    private fun loadActivitySummary() {
        transactionRepository.getUserTransactions { result ->
            activity?.runOnUiThread {
                when (result) {
                    is UserTransactionsResult.Success -> {
                        val active = result.transactions.filter { it.status.equals("ACTIVE", ignoreCase = true) }
                        val completed = result.transactions.count { it.status.equals("COMPLETED", ignoreCase = true) }
                        val overdue = active.count { tx ->
                            val rawDue = tx.dueDate ?: return@count false
                            try {
                                val normalized = rawDue.replace(" ", "T")
                                val due = LocalDateTime.parse(normalized.substring(0, 19))
                                due.isBefore(LocalDateTime.now())
                            } catch (_: Exception) {
                                false
                            }
                        }

                        tvProfileActiveBorrowingsCount.text = active.size.toString()
                        tvProfileOverdueCount.text = overdue.toString()
                        tvProfileCompletedCount.text = completed.toString()
                    }

                    is UserTransactionsResult.Unauthorized -> {
                        sessionManager.clear()
                        startActivity(Intent(requireContext(), LoginActivity::class.java))
                        requireActivity().finish()
                    }

                    is UserTransactionsResult.Error -> {
                        tvProfileActiveBorrowingsCount.text = "0"
                        tvProfileOverdueCount.text = "0"
                        tvProfileCompletedCount.text = "0"
                    }
                }
            }
        }
    }

    private fun handleError(message: String) {
        if (message.equals("UNAUTHORIZED", ignoreCase = true)) {
            sessionManager.clear()
            startActivity(Intent(requireContext(), LoginActivity::class.java))
            requireActivity().finish()
            return
        }
        Toast.makeText(requireContext(), message, Toast.LENGTH_LONG).show()
    }
}
