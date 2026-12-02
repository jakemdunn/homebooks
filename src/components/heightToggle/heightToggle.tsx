import { FC, useCallback } from "react";
import { useResizeDetector } from "react-resize-detector";
import { contentStyle, wrapperStyle } from "./heightToggle.css";
import { useConditionalClassNames } from "../../util/useConditionalClassNames";
import { HEIGHT_ONLY_ONCE_PER_FRAME } from "../../util/resizeDetection";
import { useResettableState } from "../../util/useResettableState";

export const HeightToggle: FC<
  { hidden: boolean } & React.DetailedHTMLProps<
    React.HTMLAttributes<HTMLDivElement>,
    HTMLDivElement
  >
> = ({ hidden, ...props }) => {
  const { height, ref } = useResizeDetector(HEIGHT_ONLY_ONCE_PER_FRAME);
  // Animates height only while toggling, not when the content resizes. Set
  // in the same render as the new height, so the transition applies to it.
  const [transitioning, setTransitioning] = useResettableState(true, hidden);
  const wrapperClassNames = useConditionalClassNames(
    {
      hidden,
      transitioning,
    },
    wrapperStyle,
  );
  const onTransitionEnd = useCallback(() => {
    setTransitioning(false);
  }, [setTransitioning]);

  return (
    <div
      onTransitionEnd={onTransitionEnd}
      style={{ height: hidden ? 0 : height }}
      inert={hidden}
      className={wrapperClassNames}
    >
      <div className={contentStyle} ref={ref} {...props} />
    </div>
  );
};
