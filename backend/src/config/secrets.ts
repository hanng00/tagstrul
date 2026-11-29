import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';

/** Reads one SecureString parameter, decrypted. Swappable in tests. */
export type ParameterReader = (name: string) => Promise<string | undefined>;

let ssm: SSMClient | undefined;

const readFromSsm: ParameterReader = async (name) => {
  ssm ??= new SSMClient({});
  const { Parameter } = await ssm.send(new GetParameterCommand({ Name: name, WithDecryption: true }));
  return Parameter?.Value;
};

let cached: Promise<string | undefined> | undefined;

/**
 * The Trafikverket API key, read once per Lambda container from SSM Parameter Store and kept
 * for later invocations. The parameter's name comes from `TRAFIKVERKET_API_KEY_PARAMETER`.
 *
 * Resolves to undefined when no parameter is configured or it cannot be read, so callers fall
 * back to SJ data only. A failed read is not cached, so the next invocation tries again.
 */
export function getTrafikverketApiKey(read: ParameterReader = readFromSsm): Promise<string | undefined> {
  const name = process.env.TRAFIKVERKET_API_KEY_PARAMETER;
  if (!name) return Promise.resolve(undefined);

  cached ??= read(name)
    .then((value) => value?.trim() || undefined)
    .catch((err) => {
      console.error(`[secrets] Could not read SSM parameter ${name}; Trafikverket data is off for this run:`, err);
      cached = undefined;
      return undefined;
    });
  return cached;
}

/** Forgets the cached key. Tests only. */
export function resetSecretsCache(): void {
  cached = undefined;
}
