import { createPetFromB1 } from "./petFactory";
import type { Pet, ShelterListing } from "./schema";

export function createShelterListing(
  species: "cat" | "dog",
  breed: string,
  display_name: string,
  campaign_ref: string,
): { listing: ShelterListing; pet: Pet } {
  let pet = createPetFromB1({
    owner_id: "shelter_pool",
    species,
    breed,
    name: display_name,
    entitlement_ref: campaign_ref,
  });
  pet = { ...pet, entitlement: "shelf_adopt" };
  const listing: ShelterListing = {
    listing_id: `lst_${pet.pet_id}`,
    pet_id: pet.pet_id,
    species,
    breed,
    display_name,
    campaign_ref,
    listed_at: new Date().toISOString(),
  };
  return { listing, pet };
}

export function adoptShelterPet(
  listingPet: Pet,
  new_owner_id: string,
  listing: ShelterListing,
): Pet {
  return {
    ...listingPet,
    owner_id: new_owner_id,
    entitlement: "shelf_adopt",
    entitlement_ref: listing.campaign_ref,
    hunger: 55,
    mood: 65,
    name_cognition: 8,
  };
}

export function seedDefaultShelter(): Array<{
  listing: ShelterListing;
  pet: Pet;
}> {
  return [
    createShelterListing("cat", "orange_tabby", "小橘子", "S0_campaign_01"),
    createShelterListing("dog", "mixed", "旺财", "S0_campaign_02"),
  ];
}