package com.atillo.circulend.ui.borrower

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.core.os.bundleOf
import com.atillo.circulend.R
import com.atillo.circulend.data.repository.ReturnItemResult
import com.atillo.circulend.data.repository.TransactionRepository
import com.atillo.circulend.ui.auth.LoginActivity
import com.atillo.circulend.util.SessionManager
import com.google.android.material.bottomsheet.BottomSheetDialogFragment
import com.google.android.material.textfield.TextInputEditText

class ReturnItemBottomSheetFragment : BottomSheetDialogFragment(R.layout.bottom_sheet_return_confirm) {
    private val repo = TransactionRepository()

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val transactionId = requireArguments().getLong(ARG_TRANSACTION_ID)
        val itemName = requireArguments().getString(ARG_ITEM_NAME).orEmpty()

        val tvReturnItemName = view.findViewById<TextView>(R.id.tvReturnItemName)
        val etReturnAssetTag = view.findViewById<TextInputEditText>(R.id.etReturnAssetTag)
        val btnConfirmReturn = view.findViewById<Button>(R.id.btnConfirmReturn)

        tvReturnItemName.text = "Item: $itemName"

        btnConfirmReturn.setOnClickListener {
            val tag = etReturnAssetTag.text?.toString()?.trim().orEmpty()
            if (tag.isBlank()) {
                etReturnAssetTag.error = "Asset tag is required"
                etReturnAssetTag.requestFocus()
                return@setOnClickListener
            }

            btnConfirmReturn.isEnabled = false
            repo.returnItem(transactionId, tag) { result ->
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

        private const val ARG_TRANSACTION_ID = "arg_transaction_id"
        private const val ARG_ITEM_NAME = "arg_item_name"

        fun newInstance(transactionId: Long, itemName: String): ReturnItemBottomSheetFragment {
            return ReturnItemBottomSheetFragment().apply {
                arguments = bundleOf(
                    ARG_TRANSACTION_ID to transactionId,
                    ARG_ITEM_NAME to itemName
                )
            }
        }
    }
}
