package com.atillo.circulend.ui.borrower

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.atillo.circulend.R
import com.bumptech.glide.Glide
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

data class DashboardTransactionUi(
    val transactionId: Long,
    val itemId: Long,
    val itemName: String,
    val assetTag: String,
    val borrowDate: String,
    val returnDate: String?,
    val status: String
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
            tvBorrowMeta.text = "Borrowed: ${formatDate(item.borrowDate)}"

            Glide.with(itemView.context)
                .load("https://picsum.photos/seed/dashboard-${item.itemId}/200/200")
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
    }
}
