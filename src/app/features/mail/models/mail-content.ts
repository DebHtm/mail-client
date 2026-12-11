export interface MailLink {
  readonly start: number;
  readonly end: number;
  readonly url: string;
}

export interface MailAttachment {
  readonly id: string;
  readonly name: string;
  readonly size: number;
}
