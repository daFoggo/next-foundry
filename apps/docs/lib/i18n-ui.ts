import { defineI18nUI } from "fumadocs-ui/i18n"

import { i18n } from "@/lib/i18n"

// Strings of the stock Fumadocs UI. English is built in.
export const { provider } = defineI18nUI(i18n, {
  en: { displayName: "English" },
  vi: {
    displayName: "Tiếng Việt",
    "Search(search trigger)": "Tìm kiếm",
    "Search(search dialog)": "Tìm kiếm",
    "No results found(search dialog)": "Không có kết quả",
    "On this page(table of contents)": "Trên trang này",
    "Next Page(pagination)": "Trang sau",
    "Previous Page(pagination)": "Trang trước",
    "Choose a language(language switcher)": "Chọn ngôn ngữ",
    "Toggle Theme(theme switcher)(aria-label)": "Đổi giao diện",
    "Page Not Found(404 not found page)": "Không tìm thấy trang",
  },
})
