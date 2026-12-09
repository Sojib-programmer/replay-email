export function providerLabel(provider: string | undefined): string {
  switch (provider) {
    case "google":
      return "Google";
    case "github":
      return "GitHub";
    case "azure":
    case "microsoft":
      return "Microsoft";
    case "email":
      return "Email";
    default:
      return provider ? provider.charAt(0).toUpperCase() + provider.slice(1) : "—";
  }
}
