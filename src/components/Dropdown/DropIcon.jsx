import icon from "../../assets/icons/dropdown.svg";

export default function DropIcon({ open }) {
  return (
    <>
      <img
        className={`relative max-w-5 ${!open && "rotate-270"}`}
        src={icon}
        alt="dropdown icon"
      />
    </>
  );
}
