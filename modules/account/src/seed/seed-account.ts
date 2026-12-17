/** One user's account and personal details, as the dev seed tells them. Names default to none. */
export interface SeedAccount {
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  preferredName?: string;
  /** Their avatar is the seed's sample picture, stored as if uploaded; their initials when absent. */
  picture?: true;
}
