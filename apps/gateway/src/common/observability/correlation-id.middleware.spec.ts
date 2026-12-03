import { NextFunction, Request, Response } from "express";
import { CorrelationContext } from "./correlation-context";
import { CorrelationIdMiddleware } from "./correlation-id.middleware";
import { GatewayLogger } from "./gateway-logger.service";

describe("CorrelationIdMiddleware", () => {
  let context: CorrelationContext;
  let logger: GatewayLogger;
  let middleware: CorrelationIdMiddleware;

  beforeEach(() => {
    context = new CorrelationContext();
    logger = new GatewayLogger(context);
    jest.spyOn(logger, "info").mockImplementation(() => undefined);
    middleware = new CorrelationIdMiddleware(context, logger);
  });

  it("creates an ID, returns it in a response header, and scopes it to the request", () => {
    const request = {
      method: "GET",
      path: "/api/trains",
      headers: {},
    } as unknown as Request;
    const setHeader = jest.fn();
    const response = {
      setHeader,
      once: jest.fn(),
    } as unknown as Response;
    let activeCorrelationId: string | undefined;
    const next = jest.fn(() => {
      activeCorrelationId = context.getCorrelationId();
    }) as NextFunction;

    middleware.use(request, response, next);

    const correlationId = setHeader.mock.calls[0][1] as string;
    expect(correlationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(setHeader).toHaveBeenCalledWith("x-correlation-id", correlationId);
    expect((request as Request & { correlationId: string }).correlationId).toBe(
      correlationId,
    );
    expect(activeCorrelationId).toBe(correlationId);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("creates a fresh ID instead of trusting a client-supplied ID", () => {
    const clientCorrelationId = "9c548255-4cb0-4145-b81a-63cf0db984ed";
    const request = {
      method: "GET",
      path: "/api/trains",
      headers: { "x-correlation-id": clientCorrelationId },
    } as unknown as Request;
    const setHeader = jest.fn();
    const response = {
      setHeader,
      once: jest.fn(),
    } as unknown as Response;
    let activeCorrelationId: string | undefined;

    middleware.use(
      request,
      response,
      (() => {
        activeCorrelationId = context.getCorrelationId();
      }) as NextFunction,
    );

    const correlationId = setHeader.mock.calls[0][1] as string;
    expect(correlationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(correlationId).not.toBe(clientCorrelationId);
    expect(setHeader).toHaveBeenCalledWith("x-correlation-id", correlationId);
    expect(activeCorrelationId).toBe(correlationId);

    const secondSetHeader = jest.fn();
    middleware.use(
      {
        method: "GET",
        path: "/api/trains",
        headers: { "x-correlation-id": clientCorrelationId },
      } as unknown as Request,
      { setHeader: secondSetHeader, once: jest.fn() } as unknown as Response,
      jest.fn(),
    );
    expect(secondSetHeader.mock.calls[0][1]).not.toBe(correlationId);
  });

  it("creates a fresh ID when the client supplies an invalid ID", () => {
    const request = {
      method: "GET",
      path: "/api/trains",
      headers: { "x-correlation-id": "invalid\r\nid" },
    } as unknown as Request;
    const setHeader = jest.fn();
    const response = {
      setHeader,
      once: jest.fn(),
    } as unknown as Response;

    middleware.use(request, response, jest.fn());

    const correlationId = setHeader.mock.calls[0][1] as string;
    expect(correlationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(correlationId).not.toBe("invalid\r\nid");
  });
});
