import { Metadata } from "@grpc/grpc-js";
import {
  CallHandler,
  ExecutionContext,
} from "@nestjs/common";
import { from, lastValueFrom, tap } from "rxjs";
import { CorrelationContext } from "./correlation-context";
import { CorrelationRpcInterceptor } from "./correlation-rpc.interceptor";

describe("CorrelationRpcInterceptor", () => {
  let writeSpy: jest.SpyInstance;

  beforeEach(() => {
    writeSpy = jest
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
  });

  afterEach(() => {
    writeSpy.mockRestore();
  });

  function executionContext(metadata?: Metadata): ExecutionContext {
    return {
      getArgs: () => [{}, metadata],
      getClass: () => ({ name: "TestController" }),
      getHandler: () => ({ name: "testMethod" }),
    } as unknown as ExecutionContext;
  }

  it("uses the incoming ID and scopes it to the RPC handler", async () => {
    const correlationId = "9c548255-4cb0-4145-b81a-63cf0db984ed";
    const metadata = new Metadata();
    metadata.set("x-correlation-id", correlationId);
    let activeCorrelationId: string | undefined;
    const next = {
      handle: () =>
        from(Promise.resolve("result")).pipe(
          tap(() => {
            activeCorrelationId =
              CorrelationContext.getCurrentCorrelationId();
          }),
        ),
    } as CallHandler;

    await expect(
      lastValueFrom(
        new CorrelationRpcInterceptor("identity").intercept(
          executionContext(metadata),
          next,
        ),
      ),
    ).resolves.toBe("result");

    expect(activeCorrelationId).toBe(correlationId);
  });

  it("creates an ID for RPCs without valid correlation metadata", async () => {
    let activeCorrelationId: string | undefined;
    const next = {
      handle: () =>
        from(Promise.resolve("result")).pipe(
          tap(() => {
            activeCorrelationId =
              CorrelationContext.getCurrentCorrelationId();
          }),
        ),
    } as CallHandler;

    await lastValueFrom(
      new CorrelationRpcInterceptor("catalog").intercept(
        executionContext(),
        next,
      ),
    );

    expect(activeCorrelationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
