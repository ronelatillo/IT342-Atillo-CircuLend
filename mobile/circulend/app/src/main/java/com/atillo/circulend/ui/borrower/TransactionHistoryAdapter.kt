package com.atillo.circulend.ui.borrower

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.atillo.circulend.R
import com.bumptech.glide.Glide
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

class TransactionHistoryAdapter : RecyclerView.Adapter<TransactionHistoryAdapter.VH>() {
    private val items = mutableListOf<DashboardTransactionUi>()

    fun submitList(newItems: List<DashboardTransactionUi>) {
        items.clear()
        items.addAll(newItems)
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_transaction_history, parent, false)
        return VH(v)
    }

    override fun onBindViewHolder(holder: VH, position: Int) = holder.bind(items[position])

    override fun getItemCount(): Int = items.size

    class VH(view: View) : RecyclerView.ViewHolder(view) {
        private val ivHistoryItem: ImageView = view.findViewById(R.id.ivHistoryItem)
        private val tvHistoryItemName: TextView = view.findViewById(R.id.tvHistoryItemName)
        private val tvHistoryDateRange: TextView = view.findViewById(R.id.tvHistoryDateRange)
        private val tvHistoryStatus: TextView = view.findViewById(R.id.tvHistoryStatus)

        fun bind(item: DashboardTransactionUi) {
            tvHistoryItemName.text = item.itemName
            val from = formatDate(item.borrowDate)
            val due = item.dueDate?.let { formatDate(it) } ?: "—"
            val to = item.returnDate?.let { formatDate(it) } ?: "Present"
            tvHistoryDateRange.text = "$from • Due: $due • $to"
            val overdue = item.status.equals("ACTIVE", ignoreCase = true) && item.isPastDue()
            tvHistoryStatus.text = if (overdue) "OVERDUE" else item.status.uppercase()
            tvHistoryStatus.setTextColor(if (overdue) 0xFFC62828.toInt() else 0xFF4C5057.toInt())

            Glide.with(itemView.context)
                .load("https://picsum.photos/seed/history-${item.itemId}/120/120")
                .placeholder(R.drawable.ic_launcher_foreground)
                .error(R.drawable.ic_launcher_foreground)
                .centerCrop()
                .into(ivHistoryItem)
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

        private fun DashboardTransactionUi.isPastDue(): Boolean {
            val rawDue = dueDate ?: return false
            return try {
                val normalized = rawDue.replace(" ", "T")
                val due = LocalDateTime.parse(normalized.substring(0, 19))
                due.isBefore(LocalDateTime.now())
            } catch (_: Exception) {
                false
            }
        }
    }
}
