package com.atillo.circulend.ui.borrower

import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Typeface
import androidx.core.content.ContextCompat
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.os.bundleOf
import com.atillo.circulend.R
import com.atillo.circulend.data.repository.ReturnItemResult
import com.atillo.circulend.data.repository.TransactionRepository
import com.atillo.circulend.data.remote.RetrofitClient
import com.atillo.circulend.ui.auth.LoginActivity
import com.atillo.circulend.util.SessionManager
import com.bumptech.glide.Glide
import com.google.android.material.bottomsheet.BottomSheetDialogFragment
import com.google.android.material.button.MaterialButton
import com.google.android.material.card.MaterialCardView
import com.google.android.material.textfield.TextInputEditText
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

class ReturnItemBottomSheetFragment : BottomSheetDialogFragment(R.layout.bottom_sheet_return_confirm) {
    private val repo = TransactionRepository()
    private var selectedProofUri: Uri? = null
    private var selectedCondition: String = CONDITION_GOOD

    private val pickProofLauncher = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) {
            selectedProofUri = uri
            view?.findViewById<TextView>(R.id.tvReturnPhotoFileName)?.text =
                uri.lastPathSegment?.substringAfterLast('/') ?: "proof_image"
            view?.findViewById<TextView>(R.id.tvReturnPhotoFileName)?.visibility = View.VISIBLE
        }
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val transactionId = requireArguments().getLong(ARG_TRANSACTION_ID)
        val itemName = requireArguments().getString(ARG_ITEM_NAME).orEmpty()
        val borrowDate = requireArguments().getString(ARG_BORROW_DATE).orEmpty()
        val dueDate = requireArguments().getString(ARG_DUE_DATE)
        val imageUrl = requireArguments().getString(ARG_IMAGE_URL)

        val tvReturnItemName = view.findViewById<TextView>(R.id.tvReturnItemName)
        val tvReturnBorrowed = view.findViewById<TextView>(R.id.tvReturnBorrowed)
        val tvReturnDueDate = view.findViewById<TextView>(R.id.tvReturnDueDate)
        val etReturnAssetTag = view.findViewById<TextInputEditText>(R.id.etReturnAssetTag)
        val btnConditionGood = view.findViewById<MaterialButton>(R.id.btnConditionGood)
        val btnConditionDamaged = view.findViewById<MaterialButton>(R.id.btnConditionDamaged)
        val btnConditionMissing = view.findViewById<MaterialButton>(R.id.btnConditionMissing)
        val cardReturnPhoto = view.findViewById<MaterialCardView>(R.id.cardReturnPhotoUpload)
        val tvReturnPhotoFileName = view.findViewById<TextView>(R.id.tvReturnPhotoFileName)
        val tvReturnRecordedDate = view.findViewById<TextView>(R.id.tvReturnRecordedDate)
        val btnCancelReturn = view.findViewById<Button>(R.id.btnCancelReturn)
        val btnConfirmReturn = view.findViewById<Button>(R.id.btnConfirmReturn)
        val ivPlaceholder = view.findViewById<ImageView>(R.id.ivReturnItemImage)

        tvReturnItemName.text = itemName
        tvReturnBorrowed.text = "Borrowed: ${formatDate(borrowDate)}"
        tvReturnDueDate.text = "Due date: ${dueDate?.let { formatDate(it) } ?: "—"}"
        tvReturnRecordedDate.text = "Return recorded on ${formatDate(LocalDateTime.now().toString())}"
        Glide.with(this)
            .load(resolveFileUrl(imageUrl))
            .placeholder(R.drawable.ic_launcher_foreground)
            .error(R.drawable.ic_launcher_foreground)
            .centerCrop()
            .into(ivPlaceholder)
        tvReturnPhotoFileName.visibility = View.GONE

        fun renderConditionSelection() {
            styleConditionButton(btnConditionGood, selectedCondition == CONDITION_GOOD)
            styleConditionButton(btnConditionDamaged, selectedCondition == CONDITION_DAMAGED)
            styleConditionButton(btnConditionMissing, selectedCondition == CONDITION_MISSING_PARTS)
        }
        renderConditionSelection()

        btnConditionGood.setOnClickListener {
            selectedCondition = CONDITION_GOOD
            renderConditionSelection()
        }
        btnConditionDamaged.setOnClickListener {
            selectedCondition = CONDITION_DAMAGED
            renderConditionSelection()
        }
        btnConditionMissing.setOnClickListener {
            selectedCondition = CONDITION_MISSING_PARTS
            renderConditionSelection()
        }
        cardReturnPhoto.setOnClickListener {
            if (!btnConfirmReturn.isEnabled) return@setOnClickListener
            pickProofLauncher.launch("image/*")
        }
        btnCancelReturn.setOnClickListener {
            if (!btnConfirmReturn.isEnabled) return@setOnClickListener
            dismiss()
        }

        btnConfirmReturn.setOnClickListener {
            val tag = etReturnAssetTag.text?.toString()?.trim().orEmpty()
            if (tag.isBlank()) {
                etReturnAssetTag.error = "Asset tag is required"
                etReturnAssetTag.requestFocus()
                return@setOnClickListener
            }

            btnConfirmReturn.isEnabled = false
            repo.returnItem(
                transactionId = transactionId,
                assetTag = tag,
                condition = selectedCondition,
                proofImageUri = selectedProofUri,
                context = requireContext()
            ) { result ->
                activity?.runOnUiThread {
                    when (result) {
                        is ReturnItemResult.Success -> {
                            Toast.makeText(requireContext(), "Return confirmed", Toast.LENGTH_LONG).show()
                            parentFragmentManager.setFragmentResult(
                                RESULT_KEY,
                                bundleOf("ok" to true)
                            )
                            dismiss()
                        }
                        is ReturnItemResult.Unauthorized -> {
                            SessionManager(requireContext()).clear()
                            startActivity(Intent(requireContext(), LoginActivity::class.java))
                            requireActivity().finish()
                        }
                        is ReturnItemResult.Error -> {
                            btnConfirmReturn.isEnabled = true
                            Toast.makeText(requireContext(), result.message, Toast.LENGTH_LONG).show()
                        }
                    }
                }
            }
        }
    }

    companion object {
        const val TAG = "return_item_bottom_sheet"
        const val RESULT_KEY = "return_item_result"
        private const val CONDITION_GOOD = "GOOD"
        private const val CONDITION_DAMAGED = "DAMAGED"
        private const val CONDITION_MISSING_PARTS = "MISSING_PARTS"

        private const val ARG_TRANSACTION_ID = "arg_transaction_id"
        private const val ARG_ITEM_NAME = "arg_item_name"
        private const val ARG_BORROW_DATE = "arg_borrow_date"
        private const val ARG_DUE_DATE = "arg_due_date"
        private const val ARG_IMAGE_URL = "arg_image_url"

        fun newInstance(
            transactionId: Long,
            itemName: String,
            borrowDate: String,
            dueDate: String?,
            imageUrl: String?
        ): ReturnItemBottomSheetFragment {
            return ReturnItemBottomSheetFragment().apply {
                arguments = bundleOf(
                    ARG_TRANSACTION_ID to transactionId,
                    ARG_ITEM_NAME to itemName,
                    ARG_BORROW_DATE to borrowDate,
                    ARG_DUE_DATE to dueDate,
                    ARG_IMAGE_URL to imageUrl
                )
            }
        }

        private fun formatDate(raw: String): String {
            return try {
                val normalized = raw.replace(" ", "T")
                val dt = LocalDateTime.parse(normalized.substring(0, 19))
                dt.format(DateTimeFormatter.ofPattern("MMM dd, yyyy", Locale.US))
            } catch (_: Exception) {
                raw
            }
        }

        private fun styleConditionButton(button: MaterialButton, selected: Boolean) {
            val context = button.context
            button.insetTop = 0
            button.insetBottom = 0
            button.cornerRadius = 18
            button.iconTint = ColorStateList.valueOf(if (selected) 0xFF0F9C95.toInt() else 0xFF6B7280.toInt())
            button.typeface = Typeface.DEFAULT_BOLD
            if (selected) {
                button.backgroundTintList = ColorStateList.valueOf(0xFFE6FAF8.toInt())
                button.setTextColor(0xFF0F9C95.toInt())
                button.strokeColor = ColorStateList.valueOf(0xFF18B0A7.toInt())
            } else {
                button.backgroundTintList =
                    ColorStateList.valueOf(ContextCompat.getColor(context, android.R.color.white))
                button.setTextColor(0xFF596274.toInt())
                button.strokeColor = ColorStateList.valueOf(0xFFD7DEE8.toInt())
            }
            button.strokeWidth = 2
        }

        private fun resolveFileUrl(url: String?): String? {
            val raw = url?.trim().orEmpty()
            if (raw.isBlank()) return null
            if (raw.startsWith("http://") || raw.startsWith("https://")) return raw
            val base = RetrofitClient.BASE_URL.trimEnd('/')
            return if (raw.startsWith("/")) "$base$raw" else "$base/$raw"
        }
    }
}
