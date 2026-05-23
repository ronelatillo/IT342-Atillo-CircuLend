package com.atillo.circulend.ui.borrower

import android.graphics.Color
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.TextView
import androidx.recyclerview.widget.RecyclerView
import com.atillo.circulend.R
import com.bumptech.glide.Glide

data class ExploreItemUi(
    val itemId: Long,
    val categoryId: Long?,
    val name: String,
    val category: String,
    val status: String,
    val imageUrl: String?,
    val assetTag: String,
    val description: String?
)

class ExploreItemAdapter(
    private val onViewDetails: (ExploreItemUi) -> Unit
) : RecyclerView.Adapter<ExploreItemAdapter.VH>() {
    private val items = mutableListOf<ExploreItemUi>()

    fun submitList(newItems: List<ExploreItemUi>) {
        items.clear()
        items.addAll(newItems)
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context)
            .inflate(R.layout.item_explore_card, parent, false)
        return VH(v, onViewDetails)
    }

    override fun onBindViewHolder(holder: VH, position: Int) = holder.bind(items[position])

    override fun getItemCount(): Int = items.size

    class VH(
        view: View,
        private val onViewDetails: (ExploreItemUi) -> Unit
    ) : RecyclerView.ViewHolder(view) {
        private val ivItem: ImageView = view.findViewById(R.id.ivItem)
        private val tvItemName: TextView = view.findViewById(R.id.tvItemName)
//        private val ivCategoryIcon: ImageView = view.findViewById(R.id.ivExploreCategoryIcon)
        private val tvCategory: TextView = view.findViewById(R.id.tvCategory)
        private val statusBadge: View = view.findViewById(R.id.statusBadge)
        private val ivStatusIcon: ImageView = view.findViewById(R.id.ivExploreStatusIcon)
        private val tvStatus: TextView = view.findViewById(R.id.tvStatus)
        private val btnViewDetails: View = view.findViewById(R.id.btnViewDetails)

        fun bind(item: ExploreItemUi) {
            tvItemName.text = item.name
            tvCategory.text = item.category.uppercase()
            tvStatus.text = if (item.status.equals("AVAILABLE", ignoreCase = true)) {
                "Available"
            } else {
                "Borrowed"
            }

            val isAvailable = item.status.equals("AVAILABLE", ignoreCase = true)
            tvStatus.setTextColor(Color.WHITE)
            statusBadge.setBackgroundResource(
                if (isAvailable) R.drawable.bg_status_circle else R.drawable.bg_status_circle_borrowed
            )
            ivStatusIcon.setImageResource(
                if (isAvailable) R.drawable.check else R.drawable.borrowedicon
            )
            ivStatusIcon.setColorFilter(Color.WHITE)

//            val categoryIcon = when (item.categoryId) {
//                1L -> R.drawable.electronics
//                2L -> R.drawable.sportsimage
//                3L -> R.drawable.technology
//                4L -> R.drawable.exercise
//                5L -> R.drawable.instruments
//                else -> when (item.category.trim().lowercase()) {
//                    "electronics" -> R.drawable.electronics
//                    "sports" -> R.drawable.sportsimage
//                    "technology" -> R.drawable.technology
//                    "exercise" -> R.drawable.exercise
//                    "instruments" -> R.drawable.instruments
//                    else -> android.R.drawable.ic_menu_info_details
//                }
//            }
//            ivCategoryIcon.setImageResource(categoryIcon)
//            ivCategoryIcon.setColorFilter(Color.parseColor("#8A8A8A"))

            Glide.with(itemView.context)
                .load(item.imageUrl)
                .placeholder(R.drawable.ic_launcher_foreground)
                .error(R.drawable.ic_launcher_foreground)
                .centerCrop()
                .into(ivItem)

            btnViewDetails.setOnClickListener {
                onViewDetails(item)
            }
        }
    }
}