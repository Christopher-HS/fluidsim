import { P5Canvas } from "@p5-wrapper/react";
import { useMemo, useEffect, useState } from "react";
import sketch from "../../../sketch";

export default function Sketch({ data }) {
  const [gridSize, setGridSize] = useState(64);

  useEffect(() => {
    console.log("size changed");
  }, []);
  return (
    <div className="self-start">
      <P5Canvas data={data} sketch={sketch} />
    </div>
  );
}
