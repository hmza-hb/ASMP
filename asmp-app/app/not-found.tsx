import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="text-[15px] text-muted">That page is missing.</p>
        <Link href="/" className="mt-3 inline-block text-[17px] font-semibold text-blue">
          Go home
        </Link>
      </div>
    </div>
  );
}
