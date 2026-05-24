package com.atillo.circulend.ui.borrower

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.CheckBox
import android.widget.ImageView
import android.widget.ArrayAdapter
import android.widget.TextView
import android.widget.Toast
import androidx.core.os.bundleOf
import com.atillo.circulend.R
import com.atillo.circulend.data.repository.BorrowResult
import com.atillo.circulend.data.repository.TransactionRepository
import com.atillo.circulend.ui.auth.LoginActivity
import com.atillo.circulend.util.SessionManager
import com.bumptech.glide.Glide
import com.google.android.material.bottomsheet.BottomSheetDialogFragment
import com.google.android.material.textfield.MaterialAutoCompleteTextView
import com.google.android.material.textfield.TextInputLayout
import com.google.android.material.textfield.TextInputEditText
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

class BorrowItemBottomSheetFragment : BottomSheetDialogFragment(R.layout.bottom_sheet_borrow_confirm) {
    private val repo = TransactionRepository()

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val itemId = requireArguments().getLong(ARG_ITEM_ID)
        val name = requireArguments().getString(ARG_NAME).orEmpty()
        val category = requireArguments().getString(ARG_CATEGORY).orEmpty()
        val status = requireArguments().getString(ARG_STATUS).orEmpty()
        val imageUrl = requireArguments().getString(ARG_IMAGE_URL)

        val ivBorrowItemImage = view.findViewById<ImageView>(R.id.ivBorrowItemImage)
        val tvBorrowItemName = view.findViewById<TextView>(R.id.tvBorrowItemName)
        val tvBorrowCategory = view.findViewById<TextView>(R.id.tvBorrowCategory)
        val tvBorrowStatus = view.findViewById<TextView>(R.id.tvBorrowStatus)
        val tvBorrowTimestamp = view.findViewById<TextView>(R.id.tvBorrowTimestamp)
        val tvBorrowDueDate = view.findViewById<TextView>(R.id.tvBorrowDueDate)
        val tvBorrowAgreeText = view.findViewById<TextView>(R.id.tvBorrowAgreeText)
        val cbBorrowAgree = view.findViewById<CheckBox>(R.id.cbBorrowAgree)
        val tilAssetTag = view.findViewById<TextInputLayout>(R.id.tilAssetTag)
        val etPurpose = view.findViewById<MaterialAutoCompleteTextView>(R.id.etPurpose)
        val tvBorrowError = view.findViewById<TextView>(R.id.tvBorrowError)
        val etAssetTag = view.findViewById<TextInputEditText>(R.id.etAssetTag)
        val btnConfirmBorrow = view.findViewById<Button>(R.id.btnConfirmBorrow)
        val btnBackBorrow = view.findViewById<Button>(R.id.btnBackBorrow)

        tvBorrowItemName.text = name
        tvBorrowCategory.text = category.ifBlank { "Uncategorized" }
        tvBorrowStatus.text = if (status.equals("AVAILABLE", ignoreCase = true)) "Available" else "Unavailable"
        val now = LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMM dd, yyyy hh:mm a"))
        val due = LocalDateTime.now().plusDays(1).format(DateTimeFormatter.ofPattern("MMM dd, yyyy hh:mm a"))
        val dueDateShort = LocalDateTime.now().plusDays(1).format(DateTimeFormatter.ofPattern("MMM dd, yyyy"))
        tvBorrowTimestamp.text = now
        tvBorrowDueDate.text = due
        tvBorrowAgreeText.text = "I agree to return this item by $dueDateShort."

        val purposeOptions = listOf("Academic", "Project", "Personal Use", "Event/Activity")
        etPurpose.setAdapter(
            ArrayAdapter(requireContext(), android.R.layout.simple_list_item_1, purposeOptions)
        )

        Glide.with(this)
            .load(imageUrl)
            .placeholder(R.drawable.ic_launcher_foreground)
            .error(R.drawable.ic_launcher_foreground)
            .centerCrop()
            .into(ivBorrowItemImage)

        btnBackBorrow.setOnClickListener { dismiss() }

        btnConfirmBorrow.setOnClickListener {
            tvBorrowError.visibility = View.GONE
            tilAssetTag.error = null
            val assetTag = etAssetTag.text?.toString()?.trim().orEmpty()
            if (assetTag.isBlank()) {
                tilAssetTag.error = "Asset tag is required"
                etAssetTag.requestFocus()
                return@setOnClickListener
            }
            if (!cbBorrowAgree.isChecked) {
                tvBorrowError.text = "Please confirm that you agree to return the item."
                tvBorrowError.visibility = View.VISIBLE
                return@setOnClickListener
            }

            btnConfirmBorrow.isEnabled = false
            repo.borrow(itemId = itemId, assetTag = assetTag) { result ->
                activity?.runOnUiThread {
                    when (result) {
                        is BorrowResult.Success -> {
                            Toast.makeText(
                                requireContext(),
                                "Borrow successful",
                                Toast.LENGTH_LONG
                            ).show()
                            parentFragmentManager.setFragmentResult(
                                RESULT_KEY,
                                bundleOf("ok" to true)
                            )
                            dismiss()
                        }

                        is BorrowResult.Unauthorized -> {
                            SessionManager(requireContext()).clear()
                            startActivity(Intent(requireContext(), LoginActivity::class.java))
                            requireActivity().finish()
                        }

                        is BorrowResult.Error -> {
                            btnConfirmBorrow.isEnabled = true
                            tvBorrowError.text = result.message
                            tvBorrowError.visibility = View.VISIBLE
                        }
                    }
                }
            }
        }
    }

    companion object {
        const val TAG = "borrow_item_bottom_sheet"
        const val RESULT_KEY = "borrow_result"

        private const val ARG_ITEM_ID = "arg_item_id"
        private const val ARG_NAME = "arg_name"
        private const val ARG_CATEGORY = "arg_category"
        private const val ARG_STATUS = "arg_status"
        private const val ARG_IMAGE_URL = "arg_image_url"

        fun newInstance(
            itemId: Long,
            itemName: String,
            categoryName: String,
            itemStatus: String,
            imageUrl: String?
        ): BorrowItemBottomSheetFragment {
            return BorrowItemBottomSheetFragment().apply {
                arguments = bundleOf(
                    ARG_ITEM_ID to itemId,
                    ARG_NAME to itemName,
                    ARG_CATEGORY to categoryName,
                    ARG_STATUS to itemStatus,
                    ARG_IMAGE_URL to imageUrl
                )
            }
        }
    }
}
