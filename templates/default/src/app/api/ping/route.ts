import { NMResponse } from "nirmala/server";

export const GET = async () => {
  return NMResponse.json({ message: "Pong dari Nirmala!" });
};
