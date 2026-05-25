package com.atillo.circulend.ui.borrower

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.ScrollView
import android.widget.TextView
import androidx.fragment.app.Fragment
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.atillo.circulend.R
import com.atillo.circulend.data.repository.TransactionRepository
import com.atillo.circulend.data.repository.UserTransactionsResult
import com.atillo.circulend.ui.auth.LoginActivity
import com.atillo.circulend.ui.main.MainContainerActivity
import com.atillo.circulend.util.HeaderProfileBinder
import com.atillo.circulend.util.SessionManager
import java.time.LocalDateTime

class DashboardFragment : Fragment(R.layout.fragment_dashboard) {
    private companion object {
        const val HISTORY_PAGE_SIZE = 5
    }

    private val transactionRepository = TransactionRepository()
    private val activeAdapter = ActiveBorrowsAdapter { item ->
        ReturnItemBottomSheetFragment.newInstance(
            transactionId = item.transactionId,
            itemName = item.itemName,
            borrowDate = item.borrowDate,
            dueDate = item.dueDate,
            imageUrl = item.imageFileUrl
        ).show(parentFragmentManager, ReturnItemBottomSheetFragment.TAG)
    }
    private val historyAdapter = TransactionHistoryAdapter()
    private var allHistoryTransactions: List<DashboardTransactionUi> = emptyList()
    private var currentHistoryPage = 0
    private lateinit var sessionManager: SessionManager

    private var historyPaginationWrap: LinearLayout? = null
    private var scrollViewDashboard: ScrollView? = null

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        sessionManager = SessionManager(requireContext())
        HeaderProfileBinder.bind(view, sessionManager)

        val tvActiveCount = view.findViewById<TextView>(R.id.tvActiveCount)
        val tvOverDueCount = view.findViewById<TextView>(R.id.tvOverDueCount)
        val tvHistoryCount = view.findViewById<TextView>(R.id.tvHistoryCount)
        val tvActiveCountBadge = view.findViewById<TextView>(R.id.tvActiveCountBadge)
        val tvNoActiveBorrows = view.findViewById<TextView>(R.id.tvNoActiveBorrows)
        val tvNoHistory = view.findViewById<TextView>(R.id.tvNoHistory)
        val btnHistoryPrev = view.findViewById<ImageView>(R.id.btnHistoryPrev)
        val btnHistoryNext = view.findViewById<ImageView>(R.id.btnHistoryNext)
        val profileContainer = view.findViewById<View>(R.id.profileContainer)
        val tvHistoryPageInfo = view.findViewById<TextView>(R.id.tvHistoryPageInfo)
        val progressDashboard = view.findViewById<ProgressBar>(R.id.progressDashboard)
        val rvActiveBorrows = view.findViewById<RecyclerView>(R.id.rvActiveBorrows)
        val rvTransactionHistory = view.findViewById<RecyclerView>(R.id.rvTransactionHistory)

        historyPaginationWrap = view.findViewById(R.id.historyPaginationWrap)
        scrollViewDashboard = view.findViewById(R.id.scrollViewDashboard)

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

        scrollViewDashboard?.viewTreeObserver?.addOnScrollChangedListener {
            updatePaginationVisibility()
        }
        profileContainer.setOnClickListener {
            (activity as? MainContainerActivity)?.openProfileFromHeader()
        }

        parentFragmentManager.setFragmentResultListener(
            ReturnItemBottomSheetFragment.RESULT_KEY,
            viewLifecycleOwner
        ) { _, _ ->
            loadTransactions(
                progressDashboard,
                tvActiveCount,
                tvOverDueCount,
                tvHistoryCount,
                tvActiveCountBadge,
                tvNoActiveBorrows,
                tvNoHistory,
                tvHistoryPageInfo,
                btnHistoryPrev,
                btnHistoryNext
            )
        }

        loadTransactions(
            progressDashboard,
            tvActiveCount,
            tvOverDueCount,
            tvHistoryCount,
            tvActiveCountBadge,
            tvNoActiveBorrows,
            tvNoHistory,
            tvHistoryPageInfo,
            btnHistoryPrev,
            btnHistoryNext
        )
    }

    override fun onResume() {
        super.onResume()
        view?.let { HeaderProfileBinder.bind(it, sessionManager) }
    }

    private fun updatePaginationVisibility() {
        val sv = scrollViewDashboard ?: return
        val wrap = historyPaginationWrap ?: return
        if (allHistoryTransactions.isEmpty()) {
            wrap.visibility = View.GONE
            return
        }
        val scrollY = sv.scrollY
        val totalHeight = sv.getChildAt(0)?.height ?: 0
        val svHeight = sv.height
        val atBottom = scrollY + svHeight >= totalHeight - 8
        wrap.visibility = if (atBottom) View.VISIBLE else View.GONE
    }

    private fun loadTransactions(
        progressDashboard: ProgressBar,
        tvActiveCount: TextView,
        tvOverDueCount: TextView,
        tvHistoryCount: TextView,
        tvActiveCountBadge: TextView,
        tvNoActiveBorrows: TextView,
        tvNoHistory: TextView,
        tvHistoryPageInfo: TextView,
        btnHistoryPrev: ImageView,
        btnHistoryNext: ImageView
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
                                imageFileUrl = it.imageFileUrl,
                                assetTag = it.assetTag,
                                borrowDate = it.borrowDate,
                                dueDate = it.dueDate,
                                returnDate = it.returnDate,
                                status = it.status,
                                returnCondition = it.returnCondition,
                                returnProofImageUrl = it.returnProofImageUrl
                            )
                        }
                            .sortedByDescending { it.borrowDate }

                        val active = mapped.filter { it.status.equals("ACTIVE", ignoreCase = true) }
                        val overdueCount = active.count { it.isPastDue() }
                        allHistoryTransactions = mapped
                        currentHistoryPage = 0

                        tvActiveCount.text = active.size.toString()
                        tvOverDueCount.text = overdueCount.toString()
                        tvHistoryCount.text = allHistoryTransactions.size.toString()
                        tvActiveCountBadge.text = "${active.size} items"

                        activeAdapter.submitList(active)
                        renderHistoryPage(tvNoHistory, tvHistoryPageInfo, btnHistoryPrev, btnHistoryNext)
                        updatePaginationVisibility()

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
                        historyPaginationWrap?.visibility = View.GONE
                        tvOverDueCount.text = "0"
                        tvNoActiveBorrows.text = result.message
                        tvNoHistory.text = "Unable to load history"
                    }
                }
            }
        }
    }

    private fun DashboardTransactionUi.isPastDue(): Boolean {
        val rawDue = dueDate ?: return false
        if (!status.equals("ACTIVE", ignoreCase = true)) return false
        return try {
            val normalized = rawDue.replace(" ", "T")
            val due = LocalDateTime.parse(normalized.substring(0, 19))
            due.isBefore(LocalDateTime.now())
        } catch (_: Exception) {
            false
        }
    }

    private fun renderHistoryPage(
        tvNoHistory: TextView,
        tvHistoryPageInfo: TextView,
        btnHistoryPrev: ImageView,
        btnHistoryNext: ImageView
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
