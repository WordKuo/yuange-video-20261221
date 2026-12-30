import { getInputProps, registerRoot, Still } from "remotion";
import { Cover } from "./Cover";
import { WIDTH, HEIGHT, type CoverSpec } from "./spec";

// Independent entry. No video compositions, remote fonts or episode defaults.
function CoverRoot() {
  return (
    <Still
      id="LocalCover"
      component={Cover}
      defaultProps={getInputProps<{ spec: CoverSpec }>()}
      width={WIDTH}
      height={HEIGHT}
    />
  );
}
registerRoot(CoverRoot);
