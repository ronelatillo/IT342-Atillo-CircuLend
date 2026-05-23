package com.atillo.circulend.util

import android.view.View
import android.widget.ImageView
import com.atillo.circulend.R
import com.bumptech.glide.Glide

object HeaderProfileBinder {
    fun bind(root: View, sessionManager: SessionManager) {
        val ivProfile = root.findViewById<ImageView?>(R.id.ivProfile) ?: return
        val avatarUrl = ImageUrlUtil.resolve(sessionManager.getAvatarUrl())
        if (avatarUrl.isNullOrBlank()) {
            ivProfile.setImageResource(R.drawable.user)
        } else {
            Glide.with(root)
                .load(avatarUrl)
                .placeholder(R.drawable.user)
                .error(R.drawable.user)
                .circleCrop()
                .into(ivProfile)
        }
    }
}
