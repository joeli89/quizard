import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Quizard',description:'A simple live quiz for family and friends.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
