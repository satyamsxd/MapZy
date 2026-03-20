export default function GoogleButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-center gap-3
                 px-5 py-3 rounded-xl
                 bg-white border border-gray-200
                 text-gray-700 text-sm font-semibold
                 shadow-sm hover:shadow-md
                 hover:border-gray-300 hover:bg-gray-50
                 transition-all duration-200 ease-out
                 active:scale-[0.98]"
    >
      <img
        src="https://www.svgrepo.com/show/475656/google-color.svg"
        className="w-5 h-5"
        alt="Google"
      />
      Continue with Google
    </button>
  );
}
