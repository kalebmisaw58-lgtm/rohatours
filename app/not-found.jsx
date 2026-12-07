import Link from 'next/link';

export const metadata = {
    title: '404 — Page Not Found | Iconic Ethiopia Tours',
    description: 'The page you are looking for does not exist. Return to Iconic Ethiopia Tours.',
};

export default function NotFound() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFAF4] dark:bg-[#0f1a13] px-4 text-center">
            <div className="mb-8">
                <img src="/Logoo.png" alt="Iconic Ethiopia Tours" className="h-20 w-auto object-contain mx-auto" />
            </div>

            <p className="text-[120px] font-serif leading-none text-[#1B3022] dark:text-[#E8F0EA] opacity-10 select-none">
                404
            </p>

            <h1 className="font-serif text-3xl sm:text-4xl text-[#1B3022] dark:text-[#E8F0EA] -mt-6 mb-4">
                Page Not Found
            </h1>

            <p className="text-slate-500 dark:text-slate-400 text-base max-w-md mb-10 leading-relaxed">
                The page you&apos;re looking for doesn&apos;t exist or has been moved. Let&apos;s get you back to exploring Ethiopia.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                    href="/"
                    className="px-10 py-4 rounded-full text-sm font-bold uppercase tracking-widest shadow-lg text-white"
                    style={{ background: 'linear-gradient(135deg, #C5A059, #d6b56f)' }}
                >
                    Back to Home
                </Link>
                <Link
                    href="/#destinations"
                    className="px-10 py-4 rounded-full text-sm font-bold uppercase tracking-widest border-2 border-[#1B3022] dark:border-[#C5A059] text-[#1B3022] dark:text-[#C5A059] hover:bg-[#1B3022] hover:text-white dark:hover:bg-[#C5A059] dark:hover:text-[#1B3022] transition"
                >
                    Explore Destinations
                </Link>
            </div>

            <p className="mt-16 text-xs text-slate-400 uppercase tracking-widest">
                Iconic Ethiopia Tours &mdash; Land of Origins
            </p>
        </div>
    );
}
