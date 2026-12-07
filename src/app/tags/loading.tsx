import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/Stack";

export default function LoadingTags() {
  return (
    <VStack
      gap={2}
      paddingBlock={6}
      paddingInline={4}
      className="k-tab-safe mx-auto w-full max-w-5xl min-w-0"
      aria-busy="true"
      role="status"
    >
      <Heading level={1} className="k-balance text-3xl tracking-tight">
        Tags
      </Heading>
      <Text color="secondary">Loading topics…</Text>
    </VStack>
  );
}
