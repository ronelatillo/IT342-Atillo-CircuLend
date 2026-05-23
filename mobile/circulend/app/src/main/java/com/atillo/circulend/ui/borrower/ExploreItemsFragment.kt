package com.atillo.circulend.ui.borrower

import android.content.Intent
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Shader
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewTreeObserver
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.content.res.AppCompatResources
import androidx.core.widget.doAfterTextChanged
import androidx.fragment.app.Fragment
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.atillo.circulend.R
import com.atillo.circulend.data.repository.CatalogResult
import com.atillo.circulend.data.repository.ItemRepository
import com.atillo.circulend.ui.auth.LoginActivity
import com.atillo.circulend.ui.main.MainContainerActivity
import com.atillo.circulend.util.HeaderProfileBinder
import com.atillo.circulend.util.SessionManager
import com.google.android.material.chip.Chip
import com.google.android.material.chip.ChipGroup

class ExploreItemsFragment : Fragment(R.layout.fragment_explore_items) {

    data class CategoryOption(val id: Long?, val label: String)

    private val categoryOptions = listOf(
        CategoryOption(null, "All"),
        CategoryOption(1L, "Electronics"),
        CategoryOption(2L, "Sports"),
        CategoryOption(3L, "Technology"),
        CategoryOption(4L, "Exercise"),
        CategoryOption(5L, "Instruments")
    )

    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var rv: RecyclerView
    private lateinit var etSearch: EditText
    private lateinit var chipCategories: ChipGroup
    private lateinit var chipStatus: ChipGroup
    private lateinit var paginationNumbersContainer: LinearLayout
    private lateinit var tvShowing: TextView
    private lateinit var btnPrev: ImageView
    private lateinit var btnNext: ImageView
    private lateinit var paginationBar: LinearLayout
    private lateinit var sessionManager: SessionManager

    private val adapter = ExploreItemAdapter { item ->
        parentFragmentManager.beginTransaction()
            .replace(R.id.main_fragment_container, ItemDetailsFragment.newInstance(item))
            .addToBackStack("item_details")
            .commit()
    }
    private val itemRepository = ItemRepository()

    private var selectedCategoryId: Long? = null
    private var selectedStatus: String? = null
    private var searchQuery: String? = null

    private var currentPage = 0
    private val pageSize = 12
    private var totalPages = 0
    private var totalElements = 0L

    private val handler = Handler(Looper.getMainLooper())
    private var searchRunnable: Runnable? = null

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        sessionManager = SessionManager(requireContext())
        swipeRefresh = view.findViewById(R.id.swipeRefresh)
        rv = view.findViewById(R.id.rvExploreItems)
        etSearch = view.findViewById(R.id.etSearch)
        chipCategories = view.findViewById(R.id.chipGroupCategories)
        chipStatus = view.findViewById(R.id.chipGroupStatus)
        paginationNumbersContainer = view.findViewById(R.id.paginationNumbersContainer)
        tvShowing = view.findViewById(R.id.tvShowing)
        btnPrev = view.findViewById(R.id.btnPrevPage)
        btnNext = view.findViewById(R.id.btnNextPage)
        paginationBar = view.findViewById(R.id.paginationBar)
        val profileContainer = view.findViewById<View>(R.id.profileContainer)
        HeaderProfileBinder.bind(view, sessionManager)

        rv.layoutManager = GridLayoutManager(requireContext(), 2)
        rv.adapter = adapter

        setupCategoryChips()
        setupStatusChips()
        setupSearch()
        setupPagination()
        setupDetailsBorrowResultListener()
        swipeRefresh.setOnRefreshListener { loadItems(resetPage = false) }
        profileContainer.setOnClickListener {
            (activity as? MainContainerActivity)?.openProfileFromHeader()
        }

        loadItems(resetPage = true)
    }

    override fun onResume() {
        super.onResume()
        view?.let { HeaderProfileBinder.bind(it, sessionManager) }
    }

    private fun setupDetailsBorrowResultListener() {
        parentFragmentManager.setFragmentResultListener(
            ItemDetailsFragment.RESULT_KEY_BORROWED,
            viewLifecycleOwner
        ) { _, _ ->
            loadItems(resetPage = false)
        }
    }

    private fun setupCategoryChips() {
        chipCategories.removeAllViews()

        categoryOptions.forEachIndexed { index, option ->
            val chip = Chip(requireContext()).apply {
                text = option.label
                isCheckable = true
                id = View.generateViewId()
                isChecked = index == 0
                isCheckedIconVisible = false

                // Keep chip styling consistent with the XML chip definitions.
                setChipBackgroundColorResource(R.color.chip_category_bg)
                setChipStrokeColorResource(R.color.chip_category_stroke)
                chipStrokeWidth = resources.displayMetrics.density
                setTextColor(AppCompatResources.getColorStateList(context, R.color.chip_category_text))

                val iconRes = when (option.id) {
                    1L -> R.drawable.electronics      // Electronics
                    2L -> R.drawable.sportsimage     // Sports
                    3L -> R.drawable.technology // Technology
                    4L -> R.drawable.exercise       // Exercise
                    5L -> R.drawable.instruments    // Instruments
                    else -> null
                }

                if (iconRes != null) {
                    chipIcon = AppCompatResources.getDrawable(context, iconRes)
                    isChipIconVisible = true
                    setChipIconTintResource(R.color.chip_category_icon_tint)
                    chipIconSize = 20f * resources.displayMetrics.density
                    iconStartPadding = 5f * resources.displayMetrics.density
                } else {
                    chipIcon = null
                    isChipIconVisible = false
                }
            }
            chip.setOnClickListener {
                selectedCategoryId = option.id
                loadItems(resetPage = true)
            }
            chipCategories.addView(chip)
        }
    }

    private fun setupStatusChips() {
        chipStatus.removeAllViews()

        data class StatusOption(val label: String, val value: String?, val iconRes: Int?)
        val statusOptions = listOf(
            StatusOption("All", null, null),
            StatusOption("Available", "AVAILABLE", R.drawable.check),
            StatusOption("Borrowed", "BORROWED", R.drawable.borrowedicon)
        )

        statusOptions.forEachIndexed { index, option ->
            val chip = Chip(requireContext()).apply {
                text = option.label
                isCheckable = true
                id = View.generateViewId()
                isChecked = index == 0
                isCheckedIconVisible = false

                // Match category filter visuals and selected/unselected states.
                setChipBackgroundColorResource(R.color.chip_category_bg)
                setChipStrokeColorResource(R.color.chip_category_stroke)
                chipStrokeWidth = resources.displayMetrics.density
                setTextColor(AppCompatResources.getColorStateList(context, R.color.chip_category_text))

                if (option.iconRes != null) {
                    chipIcon = AppCompatResources.getDrawable(context, option.iconRes)
                    isChipIconVisible = true
                    setChipIconTintResource(R.color.chip_category_icon_tint)
                    chipIconSize = 16f * resources.displayMetrics.density
                    iconStartPadding = 5f * resources.displayMetrics.density
                } else {
                    chipIcon = null
                    isChipIconVisible = false
                }
            }

            chip.setOnClickListener {
                selectedStatus = option.value
                loadItems(resetPage = true)
            }
            chipStatus.addView(chip)
        }
    }

    private fun setupSearch() {
        etSearch.doAfterTextChanged { editable ->
            searchRunnable?.let { handler.removeCallbacks(it) }
            searchRunnable = Runnable {
                val q = editable?.toString()?.trim().orEmpty()
                searchQuery = if (q.isBlank()) null else q
                loadItems(resetPage = true)
            }
            handler.postDelayed(searchRunnable!!, 350)
        }
    }

    private fun setupPagination() {
        btnPrev.setOnClickListener {
            if (currentPage > 0) {
                currentPage--
                loadItems(resetPage = false)
            }
        }
        btnNext.setOnClickListener {
            if (currentPage + 1 < totalPages) {
                currentPage++
                loadItems(resetPage = false)
            }
        }
    }

    private fun loadItems(resetPage: Boolean) {
        if (resetPage) currentPage = 0
        swipeRefresh.isRefreshing = true

        itemRepository.getItems(
            query = searchQuery,
            categoryId = selectedCategoryId,
            status = selectedStatus,
            page = currentPage,
            size = pageSize
        ) { result ->
            activity?.runOnUiThread {
                swipeRefresh.isRefreshing = false

                when (result) {
                    is CatalogResult.Success -> {
                        totalPages = result.totalPages
                        totalElements = result.totalElements
                        currentPage = result.page

                        val mapped = result.items.map {
                            ExploreItemUi(
                                itemId = it.itemId,
                                categoryId = it.categoryId,
                                name = it.name,
                                category = (it.categoryName ?: "Uncategorized").uppercase(),
                                status = it.status,
                                imageUrl = it.imageFileUrl,
                                assetTag = it.assetTag ?: "",
                                description = it.description
                            )
                        }
                        adapter.submitList(mapped)
                        updatePaginationUi(mapped.size)
                    }

                    is CatalogResult.Unauthorized -> {
                        SessionManager(requireContext()).clear()
                        Toast.makeText(requireContext(), "Session expired. Please login again.", Toast.LENGTH_LONG).show()
                        startActivity(Intent(requireContext(), LoginActivity::class.java))
                        requireActivity().finish()
                    }

                    is CatalogResult.Error -> {
                        paginationBar.visibility = View.GONE
                        tvShowing.visibility = View.GONE
                        Toast.makeText(requireContext(), result.message, Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
    }

    private fun updatePaginationUi(currentPageCount: Int) {
        val start = if (totalElements == 0L) 0 else (currentPage * pageSize) + 1
        val end = if (totalElements == 0L) 0 else (start + currentPageCount - 1).coerceAtMost(totalElements.toInt())
        tvShowing.text = "Showing $start-$end of $totalElements items"

        btnPrev.isEnabled = currentPage > 0
        btnNext.isEnabled = totalPages > 0 && currentPage + 1 < totalPages
        btnPrev.alpha = if (btnPrev.isEnabled) 1f else 0.45f
        btnNext.alpha = if (btnNext.isEnabled) 1f else 0.45f

        renderPageNumbers()

        // Show both whenever there is data; buttons are already enabled/disabled correctly above
        paginationBar.visibility = if (totalElements > 0) View.VISIBLE else View.GONE
        tvShowing.visibility = if (totalElements > 0) View.VISIBLE else View.GONE
    }

    private fun renderPageNumbers() {
        paginationNumbersContainer.removeAllViews()
        if (totalPages <= 0) return

        val currentDisplay = currentPage + 1
        val tokens = buildPaginationTokens(currentDisplay, totalPages)

        tokens.forEach { token ->
            val view = TextView(requireContext()).apply {
                text = if (token == -1) "..." else token.toString()
                textSize = 16f
                gravity = android.view.Gravity.CENTER
                setTypeface(typeface, android.graphics.Typeface.BOLD)
            }

            val params = LinearLayout.LayoutParams(
                if (token == currentDisplay) dpToPx(40) else LinearLayout.LayoutParams.WRAP_CONTENT,
                dpToPx(36)
            )
            params.marginStart = dpToPx(6)
            params.marginEnd = dpToPx(6)
            view.layoutParams = params

            when {
                token == currentDisplay -> {
                    view.setTextColor(Color.WHITE)
                    view.background = AppCompatResources.getDrawable(requireContext(), R.drawable.bg_pagination_page_selected)
                    view.setOnClickListener {
                        // already selected
                    }
                }
                token == -1 -> {
                    view.setTextColor(Color.parseColor("#1D2127"))
                    view.background = null
                }
                else -> {
                    view.setTextColor(Color.parseColor("#1D2127"))
                    view.background = null
                    view.setOnClickListener {
                        currentPage = token - 1
                        loadItems(resetPage = false)
                    }
                }
            }

            paginationNumbersContainer.addView(view)
        }
    }

    private fun buildPaginationTokens(currentDisplay: Int, total: Int): List<Int> {
        if (total <= 6) return (1..total).toList()

        val start: Int
        val end: Int
        when {
            currentDisplay <= 2 -> {
                start = 2
                end = 3
            }
            currentDisplay >= total - 1 -> {
                start = total - 2
                end = total - 1
            }
            else -> {
                start = currentDisplay - 1
                end = currentDisplay + 1
            }
        }

        val tokens = mutableListOf(1)
        if (start > 2) tokens += -1
        for (p in start..end) {
            if (p in 2 until total) tokens += p
        }
        if (end < total - 1) tokens += -1
        tokens += total

        return tokens
    }

    private fun dpToPx(dp: Int): Int = (dp * resources.displayMetrics.density).toInt()
}
