export const workspacePages = {
  create: {
    step: "01 / Imagine",
    title: "Start with an image.",
    description: "A photo, sketch or product reference will become the starting point for your 3D object. Furniture is just the beginning.",
    planned: ["Image upload and validation", "Server-side Hi3D generation", "Task status, failure and retry"],
    action: "Generate 3D model",
    note: "Image upload and generation will be connected in a later phase. No images are sent or stored.",
  },
  preview: {
    step: "02 / Explore",
    title: "See every angle.",
    description: "This space will hold your interactive 3D model, with room to rotate, zoom and inspect the details.",
    planned: ["Google Model Viewer canvas", "Rotate, zoom and reset camera", "AR launch on supported devices"],
    action: "View in AR",
    note: "No model or AR integration is loaded. Physical dimensions must come from a seller or your own measurements.",
  },
  "space-fit": {
    step: "03 / Experience",
    title: "Make room for it.",
    description: "Check confirmed object dimensions against the space you have, starting with furniture for compact living.",
    planned: ["Actual width, depth and height input", "Available space input", "Indicative clearance comparison"],
    action: "Check space fit",
    note: "Fit calculations are not implemented. An image or generated mesh alone cannot establish physical size.",
  },
  compare: {
    step: "04 / Decide",
    title: "Find your better fit.",
    description: "A place to compare two objects, their confirmed dimensions and the prices you enter.",
    planned: ["Two-object comparison", "User-entered prices and source links", "Confirmed dimensions side by side"],
    action: "Compare objects",
    note: "Comparison and local storage are not connected. No products or prices have been added.",
  },
} as const;
export type WorkspacePageKey = keyof typeof workspacePages;
