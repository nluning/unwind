import type { Component } from 'vue'
import HeadIcon from './icons/HeadIcon.vue'
import HandsIcon from './icons/HandsIcon.vue'
import HeartIcon from './icons/HeartIcon.vue'

// One icon per activity category (head / hands / heart), keyed by the category
// name the API uses. Shared so every screen draws the same sign.
export const categoryIcons: Record<string, Component> = {
  Head: HeadIcon,
  Hands: HandsIcon,
  Heart: HeartIcon,
}
