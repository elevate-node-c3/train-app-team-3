import { Metadata } from "@grpc/grpc-js";
import { RpcException } from "@nestjs/microservices";
import { requireGrpcFields } from "./require-grpc-fields";

describe("requireGrpcFields", () => {
  it("uses the language from metadata for missing-field errors", () => {
    const metadata = new Metadata();
    metadata.set("accept-language", "ar-EG");

    try {
      requireGrpcFields({ id: undefined }, metadata, "id");
      throw new Error("Expected missing-field validation to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(RpcException);
      expect((error as RpcException).getError()).toEqual({
        code: 3,
        message: "الحقول المطلوبة مفقودة: id",
      });
    }
  });
});
