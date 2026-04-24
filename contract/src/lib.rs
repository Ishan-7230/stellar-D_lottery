#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, log};

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,           // Instance
    TicketPrice,     // Instance
    TotalTickets,    // Instance
    TicketOwner(u32), // Persistent: Map Ticket ID to Address
}

#[contract]
pub struct LotteryContract;

#[contractimpl]
impl LotteryContract {
    /// Initializes the lottery contract with an admin and ticket price.
    pub fn initialize(env: Env, admin: Address, ticket_price: i128) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("Already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::TicketPrice, &ticket_price);
        env.storage().instance().set(&DataKey::TotalTickets, &0u32);
    }

    /// Allows a user to buy a lottery ticket.
    pub fn buy_ticket(env: Env, buyer: Address) -> u32 {
        buyer.require_auth();

        let ticket_price: i128 = env.storage().instance().get(&DataKey::TicketPrice).expect("Not initialized");
        
        // TODO: In a real app, transfer tokens from buyer to contract here.
        // For Phase 1, we focus on the state and entry logic.
        
        let mut total: u32 = env.storage().instance().get(&DataKey::TotalTickets).unwrap_or(0);
        let ticket_id = total + 1;

        // Store ticket ownership in Persistent storage to avoid unbounded instance storage
        env.storage().persistent().set(&DataKey::TicketOwner(ticket_id), &buyer);
        
        // Update total tickets
        total = ticket_id;
        env.storage().instance().set(&DataKey::TotalTickets, &total);

        log!(&env, "Ticket purchased", buyer, ticket_id);

        ticket_id
    }

    pub fn get_ticket_price(env: Env) -> i128 {
        env.storage().instance().get(&DataKey::TicketPrice).unwrap_or(0)
    }

    pub fn get_total_tickets(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::TotalTickets).unwrap_or(0)
    }

    pub fn get_ticket_owner(env: Env, ticket_id: u32) -> Option<Address> {
        env.storage().persistent().get(&DataKey::TicketOwner(ticket_id))
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::Address as _;

    #[test]
    fn test_lottery_flow() {
        let env = Env::default();
        let contract_id = env.register_contract(None, LotteryContract);
        let client = LotteryContractClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let ticket_price = 10_000_000i128; // 10 XLM (assuming 7 decimals)

        client.initialize(&admin, &ticket_price);

        assert_eq!(client.get_ticket_price(), ticket_price);
        assert_eq!(client.get_total_tickets(), 0);

        let user1 = Address::generate(&env);
        let user2 = Address::generate(&env);

        env.mock_all_auths();

        let t1 = client.buy_ticket(&user1);
        let t2 = client.buy_ticket(&user2);

        assert_eq!(t1, 1);
        assert_eq!(t2, 2);
        assert_eq!(client.get_total_tickets(), 2);
        assert_eq!(client.get_ticket_owner(&1), Some(user1));
        assert_eq!(client.get_ticket_owner(&2), Some(user2));
    }

    #[test]
    #[should_panic(expected = "Already initialized")]
    fn test_already_initialized() {
        let env = Env::default();
        let contract_id = env.register_contract(None, LotteryContract);
        let client = LotteryContractClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        client.initialize(&admin, &10);
        client.initialize(&admin, &10);
    }
}
