package com.atillo.circulend.ui.borrower

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.fragment.app.Fragment
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.atillo.circulend.R
import com.atillo.circulend.data.repository.TransactionRepository
import com.atillo.circulend.data.repository.UserTransactionsResult
import com.atillo.circulend.ui.auth.LoginActivity
import com.atillo.circulend.util.SessionManager

class DashboardFragment : Fragment(R.layout.fragment_dashboard) {
    private companion object {
        const val HISTORY_PAGE_SIZE = 5
    }

    private val transactionRepository = TransactionRepository()
    private val activeAdapter = ActiveBorrowsAdapter { item ->
        ReturnItemBottomSheetFragment.newInstance(
            transactionId = item.transactionId,
            itemName = item.itemName
        ).show(parentFragmentManager, ReturnItemBottomSheetFragment.TAG)
    }
    private val historyAdapter = TransactionHistoryAdapter()
    private var allHistoryTransactions: List<DashboardTransactionUi> = emptyList()
    private var currentHistoryPage = 0

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        val tvActiveCount = view.findViewById<TextView>(R.id.tvActiveCount)
        val tvHistoryCount = view.findViewById<TextView>(R.id.tvHistoryCount)
        val tvActiveCountBadge = view.findViewById<TextView>(R.id.tvActiveCountBadge)
        val tvNoActiveBorrows = view.findViewById<TextView>(R.id.tvNoActiveBorrows)
        val tvNoHistory = view.findViewById<TextView>(R.id.tvNoHistory)
        val historyPaginationWrap = view.findViewById<LinearLayout>(R.id.historyPaginationWrap)
        val btnHistoryPrev = view.findViewById<ImageButton>(R.id.btnHistoryPrev)
        val btnHistoryNext = view.findViewById<ImageButton>(R.id.btnHistoryNext)
        val tvHistoryPageInfo = view.findViewById<TextView>(R.id.tvHistoryPageInfo)
        val progressDashboard = view.findViewById<ProgressBar>(R.id.progressDashboard)
        val rvActiveBorrows = view.findViewById<RecyclerView>(R.id.rvActiveBorrows)
        val rvTransactionHistory = view.findViewById<RecyclerView>(R.id.rvTransactionHistory)

        rvActiveBorrows.layoutManager = LinearLayoutManager(requireContext())
        rvActiveBorrows.adapter = activeAdapter
        rvTransactionHistory.layoutManager = LinearLayoutManager(requireContext())
        rvTransactionHistory.adapter = historyAdapter

        btnHistoryPrev.setOnClickListener {
            if (currentHistoryPage > 0) {
                currentHistoryPage--
                renderHistoryPage(tvNoHistory, tvHistoryPageInfo, btnHistoryPrev, btnHistoryNext)
            }
        }

        btnHistoryNext.setOnClickListener {
            val totalPages = getTotalHistoryPages()
            if (currentHistoryPage + 1 < totalPages) {
                currentHistoryPage++
                renderHistoryPage(tvNoHistory, tvHistoryPageInfo, btnHistoryPrev, btnHistoryNext)
            }
        }

        parentFragmentManager.setFragmentResultListener(
            ReturnItemBottomSheetFragment.RESULT_KEY,
            viewLifecycleOwner
        ) { _, _ ->
            loadTransactions(
                progressDashboard,
                tvActiveCount,
                tvHistoryCount,
                tvActiveCountBadge,
                tvNoActiveBorrows,
                tvNoHistory,
                historyPaginationWrap,
                tvHistoryPageInfo,
                btnHistoryPrev,
                btnHistoryNext
            )
        }

        loadTransactions(
            progressDashboard,
            tvActiveCount,
            tvHistoryCount,
            tvActiveCountBadge,
            tvNoActiveBorrows,
            tvNoHistory,
            historyPaginationWrap,
            tvHistoryPageInfo,
            btnHistoryPrev,
            btnHistoryNext
        )
    }

    private fun loadTransactions(
        progressDashboard: ProgressBar,
        tvActiveCount: TextView,
        tvHistoryCount: TextView,
        tvActiveCountBadge: TextView,
        tvNoActiveBorrows: TextView,
        tvNoHistory: TextView,
        historyPaginationWrap: LinearLayout,
        tvHistoryPageInfo: TextView,
        btnHistoryPrev: ImageButton,
        btnHistoryNext: ImageButton
    ) {
        progressDashboard.visibility = View.VISIBLE
        transactionRepository.getUserTransactions { result ->
            activity?.runOnUiThread {
                progressDashboard.visibility = View.GONE
                when (result) {
                    is UserTransactionsResult.Success -> {
                        val mapped = result.transactions.map {
                            DashboardTransactionUi(
                                transactionId = it.transactionId,
                                itemId = it.itemId,
                                itemName = it.itemName,
                                assetTag = it.assetTag,
                                borrowDate = it.borrowDate,
                                returnDate = it.returnDate,
                                status = it.status
                            )
                        }
                            .sortedByDescending { it.borrowDate }

                        val active = mapped.filter { it.status.equals("ACTIVE", ignoreCase = true) }
                        // History now includes all transactions, even ACTIVE ones.
                        allHistoryTransactions = mapped
                        currentHistoryPage = 0

                        tvActiveCount.text = active.size.toString()
                        tvHistoryCount.text = allHistoryTransactions.size.toString()
                        tvActiveCountBadge.text = "${active.size} items"

                        activeAdapter.submitList(active)
                        renderHistoryPage(tvNoHistory, tvHistoryPageInfo, btnHistoryPrev, btnHistoryNext)
                        historyPaginationWrap.visibility =
                            if (allHistoryTransactions.isEmpty()) View.GONE else View.VISIBLE

                        tvNoActiveBorrows.visibility = if (active.isEmpty()) View.VISIBLE else View.GONE
                    }

                    is UserTransactionsResult.Unauthorized -> {
                        SessionManager(requireContext()).clear()
                        startActivity(Intent(requireContext(), LoginActivity::class.java))
                        requireActivity().finish()
                    }

                    is UserTransactionsResult.Error -> {
                        tvNoActiveBorrows.visibility = View.VISIBLE
                        tvNoHistory.visibility = View.VISIBLE
                        historyPaginationWrap.visibility = View.GONE
                        tvNoActiveBorrows.text = result.message
                        tvNoHistory.text = "Unable to load history"
                    }
                }
            }
        }
    }

    private fun renderHistoryPage(
        tvNoHistory: TextView,
        tvHistoryPageInfo: TextView,
        btnHistoryPrev: ImageButton,
        btnHistoryNext: ImageButton
    ) {
        if (allHistoryTransactions.isEmpty()) {
            historyAdapter.submitList(emptyList())
            tvNoHistory.visibility = View.VISIBLE
            tvHistoryPageInfo.text = "0 / 0"
            btnHistoryPrev.isEnabled = false
            btnHistoryNext.isEnabled = false
            return
        }

        val totalPages = getTotalHistoryPages()
        if (currentHistoryPage >= totalPages) currentHistoryPage = totalPages - 1
        if (currentHistoryPage < 0) currentHistoryPage = 0

        val from = currentHistoryPage * HISTORY_PAGE_SIZE
        val to = minOf(from + HISTORY_PAGE_SIZE, allHistoryTransactions.size)
        historyAdapter.submitList(allHistoryTransactions.subList(from, to))

        tvNoHistory.visibility = View.GONE
        tvHistoryPageInfo.text = "${currentHistoryPage + 1} / $totalPages"
        btnHistoryPrev.isEnabled = currentHistoryPage > 0
        btnHistoryNext.isEnabled = currentHistoryPage + 1 < totalPages
    }

    private fun getTotalHistoryPages(): Int {
        if (allHistoryTransactions.isEmpty()) return 0
        return (allHistoryTransactions.size + HISTORY_PAGE_SIZE - 1) / HISTORY_PAGE_SIZE
    }
}