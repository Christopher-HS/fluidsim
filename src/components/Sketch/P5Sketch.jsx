import { P5Canvas } from "@p5-wrapper/react";
import { useMemo, useEffect, useState } from "react";
import sketch from "./sketch";

export default function P5Sketch({ data }) {
  return (
    <div className="self-start">
      <P5Canvas width={window.innerHeight} data={data} sketch={sketch} />
    </div>
  );
}
