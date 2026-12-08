import { db } from '../db';
import { newId } from '../utils';
import type { Contact, ID, Input } from '../types';

export type ContactInput = Input<Contact>;

export const contactsRepo = {
  list(): Promise<Contact[]> {
    return db.contacts.orderBy('name').toArray();
  },

  get(id: ID): Promise<Contact | undefined> {
    return db.contacts.get(id);
  },

  async create(input: ContactInput): Promise<Contact> {
    const now = Date.now();
    const contact: Contact = { ...input, id: newId(), createdAt: now, updatedAt: now };
    await db.contacts.add(contact);
    return contact;
  },

  async update(id: ID, patch: Partial<ContactInput>): Promise<void> {
    await db.contacts.update(id, { ...patch, updatedAt: Date.now() });
  },
};
