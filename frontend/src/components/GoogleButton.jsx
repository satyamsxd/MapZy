export default function GoogleButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-center gap-3
                 px-5 py-3.5 rounded-xl
                 bg-white border-2 border-gray-200
                 text-gray-700 text-sm font-semibold
                 transition-all duration-200 ease-out
                 hover:border-gray-300 hover:bg-gray-50/80
                 hover:-translate-y-0.5
                 hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)]
                 active:translate-y-0 active:scale-[0.98] active:shadow-none
                 group"
    >
      <img
        src="https://www.svgrepo.com/show/475656/google-color.svg"
        className="w-5 h-5 transition-transform duration-300 group-hover:scale-110"
        alt="Google"
      />
      <span>Continue with Google</span>
    </button>
  );
}
