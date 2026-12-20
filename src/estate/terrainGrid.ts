import { beyondRail } from "../land";

export const terrainWidth = 314;
export const terrainDepth = terrainWidth + beyondRail;
export const northBank = 11 - terrainWidth / 2;
export const southBank = northBank + terrainDepth;
export const tile = 43;
export const columns = 6 * tile;
export const rows = Math.ceil(terrainDepth / (terrainWidth / 6)) * tile;
