import type { Metadata } from "next"
import Script from "next/script"
import { Space_Grotesk } from "next/font/google"
import "./styles.css"

const grotesk = Space_Grotesk({ subsets: ["latin"], display: "swap" })

const title = "Waifu Chat"
const description = "AI companions with a personality, a memory, and a model you pick."

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title,
  description,
  icons: { icon: "/favicon.svg" },
  openGraph: { title, description },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${grotesk.className} min-h-screen bg-app text-ink antialiased`}>
        <Script src="https://js.puter.com/v2/" strategy="afterInteractive" />
        {children}
      </body>
    </html>
  )
}
