<?php
use MBB\JsonService;
use MBB\Register;

class SortOrderTest extends WP_UnitTestCase {
	private Register $register;

	public function set_up(): void {
		parent::set_up();
		add_filter( 'mb_json_paths', '__return_empty_array' );
		JsonService::clear_cache();
		$this->register = new Register();
		delete_option( Register::CACHE_OPTION );
	}

	public function tear_down(): void {
		remove_filter( 'mb_json_paths', '__return_empty_array' );
		JsonService::clear_cache();
		delete_option( Register::CACHE_OPTION );
		parent::tear_down();
	}

	public function test_sorted_ascending_by_order(): void {
		$this->create_meta_box_post( 'c', 3 );
		$this->create_meta_box_post( 'a', 1 );
		$this->create_meta_box_post( 'b', 2 );

		$this->assertSame( [ 'a', 'b', 'c' ], $this->registered_ids() );
	}

	public function test_missing_order_is_treated_as_zero(): void {
		$this->create_meta_box_post( 'm', 2 );
		$this->create_meta_box_post( 'n' ); // No order.
		$this->create_meta_box_post( 'o', 1 );

		$this->assertSame( [ 'n', 'o', 'm' ], $this->registered_ids() );
	}

	public function test_same_order_keeps_original_order(): void {
		$this->create_meta_box_post( 'p', 1 );
		$this->create_meta_box_post( 'q', 1 );
		$this->create_meta_box_post( 'r', 1 );

		// Order before sorting, as returned by the data source.
		$original = array_values( wp_list_pluck(
			array_column( $this->register->get_database_meta_boxes(), 'meta_box' ),
			'id'
		) );

		$this->assertSame( $original, $this->registered_ids() );
	}

	public function test_existing_meta_boxes_are_preserved_before_sorted_ones(): void {
		$this->create_meta_box_post( 'a', 1 );

		$result = ( new Register() )->register_meta_box( [ [ 'id' => 'existing' ] ] );

		$this->assertSame( [ 'existing', 'a' ], wp_list_pluck( $result, 'id' ) );
	}

	private function registered_ids(): array {
		return array_values( wp_list_pluck( $this->register->register_meta_box( [] ), 'id' ) );
	}

	private function create_meta_box_post( string $id, ?int $order = null ): int {
		$post_id = $this->factory()->post->create( [
			'post_type'   => 'meta-box',
			'post_status' => 'publish',
			'post_name'   => $id,
			'post_title'  => $id,
		] );

		$now      = time();
		$meta_box = [
			'id'       => $id,
			'title'    => $id,
			'modified' => $now,
			'fields'   => [
				[
					'_id'  => 'subtitle_1',
					'id'   => 'subtitle',
					'type' => 'text',
					'name' => 'Subtitle',
				],
			],
		];
		if ( $order !== null ) {
			$meta_box['order'] = $order;
		}

		update_post_meta( $post_id, 'meta_box', wp_slash( $meta_box ) );
		update_post_meta( $post_id, 'settings', wp_slash( [
			'object_type' => 'post',
			'modified'    => $now,
		] ) );

		return $post_id;
	}
}
