package com.atillo.circulend.ui.borrower

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.atillo.circulend.R
import com.atillo.circulend.data.remote.RetrofitClient
import com.bumptech.glide.Glide
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

data class DashboardTransactionUi(
    val transactionId: Long,
    val itemId: Long,
    val itemName: String,
    val imageFileUrl: String?,
    val assetTag: String,
    val borrowDate: String,
    val dueDate: String?,
    val returnDate: String?,
    val status: String,
    val returnCondition: String?,
    val returnProofImageUrl: String?
)

class ActiveBorrowsAdapter(
    private val onReturnClick: (DashboardTransactionUi) -> Unit
) : RecyclerView.Adapter<ActiveBorrowsAdapter.VH>() {
    private val items = mutableListOf<DashboardTransactionUi>()

    fun submitList(newItems: List<DashboardTransactionUi>) {
        items.clear()
        items.addAll(newItems)
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_active_borrow, parent, false)
        return VH(v, onReturnClick)
    }

    override fun onBindViewHolder(holder: VH, position: Int) = holder.bind(items[position])

    override fun getItemCount(): Int = items.size

    class VH(
        view: View,
        private val onReturnClick: (DashboardTransactionUi) -> Unit
    ) : RecyclerView.ViewHolder(view) {
        private val ivBorrowItem: ImageView = view.findViewById(R.id.ivBorrowItem)
        private val tvBorrowItemName: TextView = view.findViewById(R.id.tvBorrowItemName)
        private val tvBorrowMeta: TextView = view.findViewById(R.id.tvBorrowMeta)
        private val btnReturnItem: Button = view.findViewById(R.id.btnReturnItem)

        fun bind(item: DashboardTransactionUi) {
            tvBorrowItemName.text = item.itemName
            val dueDateText = item.dueDate?.let { formatDate(it) } ?: "—"
            val overdue = item.status.equals("ACTIVE", ignoreCase = true) && item.isPastDue()
            tvBorrowMeta.text = if (overdue) {
                "Borrowed: ${formatDate(item.borrowDate)} • Overdue since: $dueDateText"
            } else {
                "Borrowed: ${formatDate(item.borrowDate)} • Due: $dueDateText"
            }
            tvBorrowMeta.setTextColor(
                if (overdue) 0xFFC62828.toInt() else 0xFF7A7E85.toInt()
            )

            Glide.with(itemView.context)
                .load(resolveFileUrl(item.imageFileUrl))
                .placeholder(R.drawable.ic_launcher_foreground)
                .error(R.drawable.ic_launcher_foreground)
                .centerCrop()
                .into(ivBorrowItem)

            btnReturnItem.setOnClickListener { onReturnClick(item) }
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

        private fun resolveFileUrl(url: String?): String? {
            val raw = url?.trim().orEmpty()
            if (raw.isBlank()) return null
            if (raw.startsWith("http://") || raw.startsWith("https://")) return raw
            val base = RetrofitClient.BASE_URL.trimEnd('/')
            return if (raw.startsWith("/")) "$base$raw" else "$base/$raw"
        }
    }
}
