export default function GoogleButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full border py-2 rounded-lg flex justify-center gap-2"
    >
      <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5" />
      Continue with Google
    </button>
  );
}
