import { afterEach, expect, it, vi } from "vitest";
import { maxAvatarUploadSize } from "./employee-avatar-file";
import { prepareAvatarUpload } from "./prepare-avatar-upload";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const smallGif = () => new File(["image"], "avatar.gif", { type: "image/gif" });

function stubImageDecoder() {
  const close = vi.fn();
  const decode = vi.fn().mockResolvedValue({ width: 2048, height: 1024, close });
  vi.stubGlobal("createImageBitmap", decode);
  return { close, decode };
}

it("leaves small decodable GIFs unchanged", async () => {
  const { close, decode } = stubImageDecoder();
  const file = smallGif();
  await expect(prepareAvatarUpload(file, "image/gif")).resolves.toBe(file);
  expect(decode).toHaveBeenCalledExactlyOnceWith(file);
  expect(close).toHaveBeenCalledOnce();
});

it("resizes a large image further if the first encoding exceeds the GraphQL budget", async () => {
  const { close } = stubImageDecoder();
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob")
    .mockImplementationOnce((callback) => callback(new Blob([new Uint8Array(maxAvatarUploadSize + 1)])))
    .mockImplementationOnce((callback) => callback(new Blob(["PNG"])));
  const file = new File([new Uint8Array(5 * 1024 * 1024)], "avatar.GIF", { type: "image/gif" });

  const output = await prepareAvatarUpload(file, "image/gif");

  expect(output).toMatchObject({ name: "avatar.png", type: "image/png", size: 3 });
  expect(drawImage).toHaveBeenNthCalledWith(1, expect.anything(), 0, 0, 768, 384);
  expect(drawImage).toHaveBeenNthCalledWith(2, expect.anything(), 0, 0, 576, 288);
  expect(close).toHaveBeenCalledOnce();
});

it("rejects a mislabeled or corrupt image that the browser cannot decode", async () => {
  const { decode, close } = stubImageDecoder();
  decode.mockRejectedValueOnce(new Error("Image decoding failed"));
  await expect(prepareAvatarUpload(smallGif(), "image/gif")).resolves.toBeNull();
  expect(close).not.toHaveBeenCalled();
});
