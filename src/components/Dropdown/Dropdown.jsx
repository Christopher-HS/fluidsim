import { useEffect, useState } from "react";
import DropIcon from "./DropIcon";
import Tooltip from "@mui/material/Tooltip";

export default function Dropdown({ dropdown }) {
  const [open, setOpen] = useState(true);

  const handleToggle = () => {
    setOpen(!open);
  };

  return (
    <>
      {" "}
      <div className="w-full">
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md text-sm  h-10 px-4 py-2"
          onClick={handleToggle}
        >
          <p className="">{dropdown.name}</p>
          <span className="ml-2">{<DropIcon open={open} />}</span>
        </button>
        {open && (
          <div className="left-1  top-12 w-auto">
            <ul className="h-auto w-auto shadow-md rounded-md p-1 border">
              {dropdown.items.map((item, index) => (
                <li
                  key={index}
                  className={`relative ${index % 2 == 0 && "bg-[#00000010]"} flex items-center gap-2 px-4 py-1 text-sm hover:bg-gray-100 rounded-md`}
                >
                  <Tooltip title={item.tooltip}>
                    <p className="whitespace-nowrap">{item.title}</p>
                  </Tooltip>
                  <div className="pl-2 grow basis-100">{item.input}</div>
                  <div className="pl-2 shrink basis-30">{item.value}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
