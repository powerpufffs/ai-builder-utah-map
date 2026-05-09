import { useEffect } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { CameraState } from "./deck-map";

const MAX_MAP_PITCH = 72;
const OPTION_DRAG_BEARING_DEGREES_PER_PIXEL = 0.45;
const OPTION_DRAG_PITCH_DEGREES_PER_PIXEL = 0.38;
const OPTION_DRAG_CLICK_TOLERANCE_PX = 3;

type UseOptionCameraDragArgs = {
  cameraFromMap: (map: MapRef) => CameraState;
  isMapLoaded: boolean;
  isOptionCameraDraggingRef: { current: boolean };
  mapRef: { current: MapRef | null };
  onCameraChange: (camera: CameraState) => void;
  setCurrentCamera: (camera: CameraState) => void;
  shouldSnapCameraToFlat: (camera: CameraState) => boolean;
  snapCameraToFlat: (map: MapRef) => void;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function useOptionCameraDrag({
  cameraFromMap,
  isMapLoaded,
  isOptionCameraDraggingRef,
  mapRef,
  onCameraChange,
  setCurrentCamera,
  shouldSnapCameraToFlat,
  snapCameraToFlat,
}: UseOptionCameraDragArgs) {
  useEffect(() => {
    const draggingRef = isOptionCameraDraggingRef;

    if (!isMapLoaded) {
      return undefined;
    }

    const map = mapRef.current;

    if (!map) {
      return undefined;
    }

    const activeMap: MapRef = map;
    const canvasContainer = activeMap.getCanvasContainer();
    let restoreCursor = "";
    let suppressNextClick = false;
    let dragState: {
      moved: boolean;
      startBearing: number;
      startPitch: number;
      startX: number;
      startY: number;
    } | null = null;

    function finishOptionCameraDrag() {
      if (!dragState) {
        return;
      }

      const shouldSuppressClick = dragState.moved;
      dragState = null;
      draggingRef.current = false;
      canvasContainer.style.cursor = restoreCursor;
      window.removeEventListener("mousemove", handleMouseMove, true);
      window.removeEventListener("mouseup", handleMouseUp, true);

      if (!shouldSuppressClick) {
        return;
      }

      suppressNextClick = true;
      const nextCamera = cameraFromMap(activeMap);
      setCurrentCamera(nextCamera);

      if (shouldSnapCameraToFlat(nextCamera)) {
        snapCameraToFlat(activeMap);
        return;
      }

      onCameraChange(nextCamera);
    }

    function eventStartedOnMapCanvas(event: MouseEvent) {
      if (!(event.target instanceof Node)) {
        return false;
      }

      if (!canvasContainer.contains(event.target)) {
        return false;
      }

      return !(
        event.target instanceof Element &&
        event.target.closest(".maplibregl-ctrl")
      );
    }

    function preventMapDefault(event: MouseEvent) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }

    function handleMouseDown(event: MouseEvent) {
      if (
        dragState ||
        event.defaultPrevented ||
        event.button !== 0 ||
        !event.altKey ||
        !eventStartedOnMapCanvas(event)
      ) {
        return;
      }

      preventMapDefault(event);
      activeMap.stop();
      restoreCursor = canvasContainer.style.cursor;
      canvasContainer.style.cursor = "grabbing";
      draggingRef.current = true;
      dragState = {
        moved: false,
        startBearing: activeMap.getBearing(),
        startPitch: activeMap.getPitch(),
        startX: event.clientX,
        startY: event.clientY,
      };
      window.addEventListener("mousemove", handleMouseMove, true);
      window.addEventListener("mouseup", handleMouseUp, true);
    }

    function handleMouseMove(event: MouseEvent) {
      if (!dragState) {
        return;
      }

      preventMapDefault(event);

      if ((event.buttons & 1) !== 1) {
        finishOptionCameraDrag();
        return;
      }

      const deltaX = event.clientX - dragState.startX;
      const deltaY = event.clientY - dragState.startY;
      dragState.moved ||=
        Math.abs(deltaX) > OPTION_DRAG_CLICK_TOLERANCE_PX ||
        Math.abs(deltaY) > OPTION_DRAG_CLICK_TOLERANCE_PX;

      activeMap.jumpTo({
        bearing:
          dragState.startBearing +
          deltaX * OPTION_DRAG_BEARING_DEGREES_PER_PIXEL,
        pitch: clamp(
          dragState.startPitch - deltaY * OPTION_DRAG_PITCH_DEGREES_PER_PIXEL,
          0,
          MAX_MAP_PITCH,
        ),
      });
      setCurrentCamera(cameraFromMap(activeMap));
    }

    function handleMouseUp(event: MouseEvent) {
      if (!dragState) {
        return;
      }

      preventMapDefault(event);
      finishOptionCameraDrag();
    }

    function handleClick(event: MouseEvent) {
      if (!suppressNextClick || !eventStartedOnMapCanvas(event)) {
        return;
      }

      suppressNextClick = false;
      preventMapDefault(event);
    }

    window.addEventListener("mousedown", handleMouseDown, true);
    window.addEventListener("click", handleClick, true);

    return () => {
      draggingRef.current = false;
      dragState = null;
      canvasContainer.style.cursor = restoreCursor;
      window.removeEventListener("mousedown", handleMouseDown, true);
      window.removeEventListener("mousemove", handleMouseMove, true);
      window.removeEventListener("mouseup", handleMouseUp, true);
      window.removeEventListener("click", handleClick, true);
    };
  }, [
    cameraFromMap,
    isMapLoaded,
    isOptionCameraDraggingRef,
    mapRef,
    onCameraChange,
    setCurrentCamera,
    shouldSnapCameraToFlat,
    snapCameraToFlat,
  ]);
}
