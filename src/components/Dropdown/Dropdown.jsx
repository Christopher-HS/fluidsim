import { useEffect, useState } from "react";
import DropIcon from "./DropIcon";

export default function Dropdown({ dropdown }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    console.log(dropdown.name);
    console.log(dropdown.items[0].title);
  }, []);

  const handleToggle = () => {
    setOpen(!open);
  };

  return (
    <>
      {" "}
      <div className="">
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md text-sm  h-10 px-4 py-2"
          onClick={handleToggle}
        >
          <p className="">{dropdown.name}</p>
          <span className="ml-2">{<DropIcon open={open} />}</span>
        </button>
        {open && (
          <div className="left-1  top-12">
            <ul className="h-auto shadow-md rounded-md p-1 border">
              {dropdown.items.map((item, index) => (
                <li
                  key={index}
                  className={`relative flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 rounded-md`}
                >
                  {item.title}
                  {item.input}
                  {item.value}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
