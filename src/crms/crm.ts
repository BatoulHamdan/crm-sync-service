import type { Tokens } from "../connections/token.js";
import type { Contact } from "../contacts/contact.js";

export type ContactPage = {
  contacts: Contact[];
  next: string | null;
};

export type Crm = {
  name: string;
  refresh(refreshToken: string): Promise<Tokens>;
  getPage(
    accessToken: string,
    externalAccountId: string,
    cursor: string | null,
  ): Promise<ContactPage>;
};