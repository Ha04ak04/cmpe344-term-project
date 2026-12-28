import { useChatLanguage } from "../lib/chat-language";

type Props = {
  className?: string;
  label?: string;
  autoLabel?: string;
};

export function ChatLanguageSelect({
  className,
  label = "Chat language",
  autoLabel = "Auto",
}: Props) {
  const { preference, chooseLanguage } = useChatLanguage();
  return (
    <select
      className={className}
      aria-label={label}
      title={label}
      value={preference}
      onChange={(event) => chooseLanguage(event.currentTarget.value)}
    >
      <option value="auto">{autoLabel}</option>
      <option value="en" lang="en">
        English
      </option>
      <option value="ar" lang="ar">
        العربية
      </option>
      <option value="tr" lang="tr">
        Türkçe
      </option>
    </select>
  );
}
